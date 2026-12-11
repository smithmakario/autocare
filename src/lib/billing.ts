import "server-only";

import { randomUUID } from "node:crypto";
import type { PersonIdentity } from "../../cursor/identity";
import { sql, withTransaction } from "@/lib/db";
import { addYears, asDate, todayLagos } from "@/lib/format";
import { ANNUAL_NAIRA } from "@/lib/plan";
import { ownerKey } from "@/lib/viewer";

/** ₦1,000 a year, stored in kobo. */
export const ANNUAL_KOBO = 100_000;
export { ANNUAL_NAIRA };

const FOUNDING_ADMINS = ["sisanmi.smith@makarioworks.com"];

export type PlanStatus = "active" | "expired" | "revoked" | "none";

export type SubscriptionView = {
  status: Exclude<PlanStatus, "none">;
  renewsOn: string;
  startedOn: string;
  amountKobo: number;
};

export type PersonAccess = {
  owner: string;
  stage: string;
  name: string;
  email: string;
  superAdmin: boolean;
  preview: boolean;
  active: boolean;
  /** True until the owner finishes the first-run introduction, or turns it on again in Settings. */
  oobx: boolean;
  subscription: SubscriptionView | null;
};

export type RosterEntry = {
  owner: string;
  name: string;
  email: string;
  superAdmin: boolean;
  status: PlanStatus;
  renewsOn: string | null;
  startedOn: string | null;
};

type SubscriptionRow = {
  id: string;
  status: string;
  renews_on: string;
  started_on: string;
  amount_kobo: unknown;
};

function publishedApp(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

export function foundingAdmin(email: string): boolean {
  const value = email.trim().toLowerCase();
  if (value === "") return false;
  if (FOUNDING_ADMINS.includes(value)) return true;
  const extra = (process.env.SUPER_ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  if (extra.includes(value)) return true;
  return !publishedApp() && value === "dev@example.com";
}

function planStatus(status: string, renewsOn: string, today: string): Exclude<PlanStatus, "none"> {
  if (status === "revoked") return "revoked";
  if (status === "active" && renewsOn >= today) return "active";
  return "expired";
}

function isoDate(value: unknown): string | null {
  return asDate(value);
}

function toView(row: SubscriptionRow, today: string): SubscriptionView | null {
  const renewsOn = isoDate(row.renews_on);
  const startedOn = isoDate(row.started_on);
  if (!renewsOn || !startedOn) return null;
  return {
    status: planStatus(row.status, renewsOn, today),
    renewsOn,
    startedOn,
    amountKobo: Number(row.amount_kobo),
  };
}

async function latestSubscription(owner: string): Promise<SubscriptionRow | null> {
  const rows = await sql<SubscriptionRow>(
    `select id, status, renews_on, started_on, amount_kobo
     from subscriptions
     where owner = $1
     order by created_at desc
     limit 1`,
    [owner],
  );
  return rows[0] ?? null;
}

export async function touchPerson(identity: PersonIdentity, today = todayLagos()): Promise<PersonAccess> {
  const owner = ownerKey(identity);
  const email = identity.email.trim();
  const name = identity.name.trim() || email || "Member";
  const superAdmin = foundingAdmin(email);
  const rows = await sql<{ role: string; oobx_enabled: boolean }>(
    `insert into subscribers (owner, email, display_name, role)
     values ($1, $2, $3, $4)
     on conflict (owner) do update set
       email = excluded.email,
       display_name = excluded.display_name,
       role = case
         when subscribers.role = 'super_admin' or excluded.role = 'super_admin' then 'super_admin'
         else subscribers.role
       end,
       seen_at = now()
     returning role, oobx_enabled`,
    [owner, email, name, superAdmin ? "super_admin" : "member"],
  );
  const row = await latestSubscription(owner);
  const subscription = row ? toView(row, today) : null;
  return {
    owner,
    stage: identity.stage,
    name,
    email,
    superAdmin: superAdmin || rows[0]?.role === "super_admin",
    preview: identity.stage === "preview",
    active: subscription?.status === "active",
    oobx: rows[0]?.oobx_enabled !== false,
    subscription,
  };
}

export async function recordAnnual(owner: string, note: string, today = todayLagos()): Promise<void> {
  const current = await latestSubscription(owner);
  const currentView = current ? toView(current, today) : null;
  const open = currentView?.status === "active";
  if (open && current && currentView) {
    const renewsOn = addYears(currentView.renewsOn, 1);
    await withTransaction(async (query) => {
      const updated = await query<{ id: string }>(
        `update subscriptions
         set renews_on = $1, amount_kobo = $2
         where id = $3 and owner = $4 and status = 'active' and renews_on >= $5
         returning id`,
        [renewsOn, ANNUAL_KOBO, current.id, owner, today],
      );
      const id = updated[0]?.id;
      if (!id) throw new Error("subscription was not extended");
      await query(
        `insert into subscription_payments (id, subscription_id, owner, amount_kobo, paid_on, note)
         values ($1, $2, $3, $4, $5, $6)`,
        [randomUUID(), id, owner, ANNUAL_KOBO, today, note],
      );
    });
    return;
  }

  const id = randomUUID();
  await withTransaction(async (query) => {
    await query(
      `insert into subscriptions (id, owner, plan, status, amount_kobo, started_on, renews_on)
       values ($1, $2, 'annual', 'active', $3, $4, $5)`,
      [id, owner, ANNUAL_KOBO, today, addYears(today, 1)],
    );
    await query(
      `insert into subscription_payments (id, subscription_id, owner, amount_kobo, paid_on, note)
       values ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), id, owner, ANNUAL_KOBO, today, note],
    );
  });
}

export async function revokePlan(owner: string, today = todayLagos()): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `update subscriptions
     set status = 'revoked', cancelled_on = $2
     where id = (
       select id from subscriptions
       where owner = $1 and status = 'active' and renews_on >= $2
       order by created_at desc
       limit 1
     )
     returning id`,
    [owner, today],
  );
  return rows.length > 0;
}

export async function setAdmin(owner: string, superAdmin: boolean): Promise<void> {
  await sql(
    `update subscribers set role = $2 where owner = $1`,
    [owner, superAdmin ? "super_admin" : "member"],
  );
}

export async function subscriberEmail(owner: string): Promise<string | null> {
  const rows = await sql<{ email: string }>(`select email from subscribers where owner = $1`, [owner]);
  return rows[0]?.email ?? null;
}

export async function loadRoster(stage: string, today = todayLagos()): Promise<RosterEntry[]> {
  const rows = await sql<{
    owner: string;
    email: string;
    display_name: string;
    role: string;
    status: string | null;
    renews_on: string | null;
    started_on: string | null;
  }>(
    `select s.owner, s.email, s.display_name, s.role,
            sub.status, sub.renews_on, sub.started_on
     from subscribers s
     left join lateral (
       select status, renews_on, started_on
       from subscriptions
       where owner = s.owner
       order by created_at desc
       limit 1
     ) sub on true
     where starts_with(s.owner, $1)
     order by s.seen_at desc`,
    [`${stage}:`],
  );
  return rows.map((row) => {
    const renewsOn = isoDate(row.renews_on);
    const startedOn = isoDate(row.started_on);
    return {
      owner: row.owner,
      name: row.display_name || "Member",
      email: row.email,
      superAdmin: row.role === "super_admin",
      status: row.status && renewsOn ? planStatus(row.status, renewsOn, today) : "none",
      renewsOn,
      startedOn,
    };
  });
}

export async function yearCollectedKobo(stage: string, today = todayLagos()): Promise<number> {
  const year = today.slice(0, 4);
  const rows = await sql<{ total: unknown }>(
    `select coalesce(sum(amount_kobo), 0) as total
     from subscription_payments
     where starts_with(owner, $1) and paid_on >= $2 and paid_on <= $3`,
    [`${stage}:`, `${year}-01-01`, `${year}-12-31`],
  );
  return Number(rows[0]?.total ?? 0);
}
