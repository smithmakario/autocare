import { Suspense } from "react";
import { AccessWall, AutomatedNotice } from "@/components/access-wall";
import { AdminActions } from "@/components/admin-actions";
import { Fallback } from "@/components/fallback";
import { Stamp } from "@/components/stamp";
import { foundingAdmin, loadRoster, yearCollectedKobo, type PlanStatus } from "@/lib/billing";
import { formatDate, formatNaira } from "@/lib/format";
import { ANNUAL_NAIRA } from "@/lib/plan";
import { readSession } from "@/lib/session";

export default function Page() {
  return (
    <Suspense fallback={<Fallback label="Loading the studio…" />}>
      <AdminPage />
    </Suspense>
  );
}

const statusCopy: Record<PlanStatus, { label: string; tone: "current" | "soon" | "overdue" | "undated" }> = {
  active: { label: "Active", tone: "current" },
  expired: { label: "Ended", tone: "soon" },
  revoked: { label: "Revoked", tone: "overdue" },
  none: { label: "No plan", tone: "undated" },
};

async function AdminPage() {
  const session = await readSession();
  if (session.state === "signed-out") return <AccessWall result={{ signedOut: true }} />;
  if (session.state === "automated") return <AutomatedNotice />;
  if (!session.access.superAdmin) {
    return (
      <section className="py-6">
        <h1 className="font-heading text-3xl tracking-tight">Studio</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          The studio is for the super admin. Your garage and plan stay on the other tabs.
        </p>
      </section>
    );
  }

  const { access } = session;
  const [roster, collected] = await Promise.all([
    loadRoster(access.stage),
    yearCollectedKobo(access.stage),
  ]);
  const active = roster.filter((entry) => entry.status === "active").length;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Stamp tone="current">Super admin</Stamp>
        <h1 className="mt-2 font-heading text-3xl tracking-tight md:text-5xl">Studio</h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          Members subscribe at {ANNUAL_NAIRA} a year. Record a payment, add a year, or revoke access.
          Each person only sees their own garage.
        </p>
      </div>
      {access.preview ? (
        <p className="rounded-2xl border bg-card px-4 py-3 text-sm">
          Preview members are separate from the published studio.
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="People" value={String(roster.length)} />
        <Stat label="Active years" value={String(active)} />
        <Stat label="Collected this year" value={formatNaira(collected)} />
      </div>
      <ul className="flex flex-col gap-3">
        {roster.map((entry) => {
          const stamp = statusCopy[entry.status];
          return (
            <li key={entry.owner} className="rounded-3xl border bg-card px-4 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <Stamp tone={stamp.tone}>{stamp.label}</Stamp>
                {entry.superAdmin ? <Stamp tone="current">Super admin</Stamp> : null}
              </div>
              <h2 className="mt-2 font-heading text-2xl tracking-tight">{entry.name}</h2>
              {entry.email ? <p className="text-sm text-muted-foreground">{entry.email}</p> : null}
              <p className="mt-2 text-sm">
                {entry.renewsOn && entry.status === "active"
                  ? `Renews ${formatDate(entry.renewsOn)}`
                  : entry.renewsOn
                    ? `Last term ended ${formatDate(entry.renewsOn)}`
                    : "Has not subscribed."}
              </p>
              <AdminActions
                owner={entry.owner}
                active={entry.status === "active"}
                superAdmin={entry.superAdmin}
                founding={foundingAdmin(entry.email)}
                self={entry.owner === access.owner}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border bg-card px-4 py-3">
      <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">{label}</p>
      <p className="mt-1 font-mono text-2xl">{value}</p>
    </div>
  );
}
