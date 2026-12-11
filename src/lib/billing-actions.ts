"use server";

import { refresh, revalidatePath } from "next/cache";
import { IdentityError } from "../../cursor/identity";
import { foundingAdmin, recordAnnual, revokePlan, setAdmin, subscriberEmail } from "@/lib/billing";
import { assertWriteAllowed, WriteRefused } from "@/lib/csrf";
import { sql } from "@/lib/db";
import { readSession, sameStage } from "@/lib/session";
import type { ActionResult } from "@/lib/actions";

function saved(): ActionResult {
  revalidatePath("/", "layout");
  refresh();
  return { ok: true };
}

async function adminOwner(formData: FormData): Promise<{ actor: string; owner: string } | { error: string }> {
  try {
    await assertWriteAllowed();
  } catch (error) {
    if (error instanceof WriteRefused) return { error: "That request was refused." };
    throw error;
  }
  const session = await readSession();
  if (session.state !== "person" || !session.access.superAdmin) {
    return { error: "Only a super admin can change subscriptions." };
  }
  const owner = formData.get("owner");
  if (typeof owner !== "string" || !sameStage(session.access, owner)) {
    return { error: "That member is not in this studio." };
  }
  return { actor: session.access.owner, owner };
}

export async function setOobx(formData: FormData): Promise<ActionResult> {
  try {
    await assertWriteAllowed();
    const session = await readSession();
    if (session.state !== "person") return { ok: false, error: "Sign in to change settings." };
    const enabled = formData.get("enabled") === "1";
    const next = formData.get("next");
    const afterOff = next === "/" || next === "/garages" ? next : "/settings";
    await sql(`update subscribers set oobx_enabled = $2 where owner = $1`, [session.access.owner, enabled]);
    revalidatePath("/", "layout");
    refresh();
    return { ok: true, redirectTo: enabled ? "/" : afterOff };
  } catch (error) {
    if (error instanceof WriteRefused) return { ok: false, error: "That request was refused." };
    console.error("oobx update failed");
    return { ok: false, error: "The setting was not saved. Try again." };
  }
}

export async function subscribeAnnual(): Promise<ActionResult> {
  try {
    await assertWriteAllowed();
    const session = await readSession();
    if (session.state === "signed-out") return { ok: false, error: "Sign in with Cursor to subscribe." };
    if (session.state === "automated") {
      return { ok: false, error: "Subscriptions are for a signed-in person." };
    }
    if (session.access.superAdmin) return { ok: false, error: "A super admin seat is already included." };
    await recordAnnual(session.access.owner, "Annual subscription");
    return saved();
  } catch (error) {
    if (error instanceof IdentityError) return { ok: false, error: "Sign in with Cursor to subscribe." };
    if (error instanceof WriteRefused) return { ok: false, error: "That request was refused." };
    console.error("subscribe failed");
    return { ok: false, error: "The subscription was not recorded. Try again." };
  }
}

export async function grantYear(formData: FormData): Promise<ActionResult> {
  const gate = await adminOwner(formData);
  if ("error" in gate) return { ok: false, error: gate.error };
  await recordAnnual(gate.owner, "Recorded by super admin");
  return saved();
}

export async function revokeSubscription(formData: FormData): Promise<ActionResult> {
  const gate = await adminOwner(formData);
  if ("error" in gate) return { ok: false, error: gate.error };
  const revoked = await revokePlan(gate.owner);
  if (!revoked) return { ok: false, error: "There is no active year to revoke." };
  return saved();
}

export async function promoteAdmin(formData: FormData): Promise<ActionResult> {
  const gate = await adminOwner(formData);
  if ("error" in gate) return { ok: false, error: gate.error };
  await setAdmin(gate.owner, true);
  return saved();
}

export async function demoteAdmin(formData: FormData): Promise<ActionResult> {
  const gate = await adminOwner(formData);
  if ("error" in gate) return { ok: false, error: gate.error };
  if (gate.owner === gate.actor) return { ok: false, error: "Keep your own super admin seat." };
  const email = await subscriberEmail(gate.owner);
  if (email != null && foundingAdmin(email)) {
    return { ok: false, error: "That super admin seat stays with the studio." };
  }
  await setAdmin(gate.owner, false);
  return saved();
}
