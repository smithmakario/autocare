import { Suspense } from "react";
import { AccessWall, AutomatedNotice } from "@/components/access-wall";
import { Fallback } from "@/components/fallback";
import { PlanCard } from "@/components/plan-card";
import { Stamp } from "@/components/stamp";
import { formatDate } from "@/lib/format";
import { ANNUAL_NAIRA } from "@/lib/plan";
import { readSession } from "@/lib/session";

export default function Page() {
  return (
    <Suspense fallback={<Fallback label="Loading the plan…" />}>
      <AccountPage />
    </Suspense>
  );
}

async function AccountPage() {
  const session = await readSession();
  if (session.state === "signed-out") return <AccessWall result={{ signedOut: true }} />;
  if (session.state === "automated") return <AutomatedNotice />;
  const { access } = session;
  const renews = access.subscription?.status === "active" ? access.subscription.renewsOn : null;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {access.superAdmin ? <Stamp tone="current">Super admin</Stamp> : null}
          {renews ? <Stamp tone="current">Active</Stamp> : <Stamp tone="soon">No active year</Stamp>}
        </div>
        <h1 className="mt-2 font-heading text-3xl tracking-tight md:text-5xl">Your plan</h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          {access.name}
          {access.email ? ` · ${access.email}` : ""}. The garage is {ANNUAL_NAIRA} a year.
          {renews ? ` This year runs until ${formatDate(renews)}.` : ""}
        </p>
      </div>
      {access.preview ? (
        <p className="rounded-2xl border bg-card px-4 py-3 text-sm">
          This is a preview copy. A subscription here does not open the published garage.
        </p>
      ) : null}
      <PlanCard access={access} />
    </div>
  );
}
