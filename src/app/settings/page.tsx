import { Suspense } from "react";
import { AccessWall, AutomatedNotice } from "@/components/access-wall";
import { Fallback } from "@/components/fallback";
import { DeleteProfile } from "@/components/delete-profile";
import { OobxSwitch } from "@/components/oobx-switch";
import { readSession } from "@/lib/session";

export default function Page() {
  return (
    <Suspense fallback={<Fallback label="Loading settings…" />}>
      <SettingsPage />
    </Suspense>
  );
}

async function SettingsPage() {
  const session = await readSession();
  if (session.state === "signed-out") return <AccessWall result={{ signedOut: true }} />;
  if (session.state === "automated") return <AutomatedNotice />;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-heading text-3xl tracking-tight md:text-5xl">Settings</h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          {session.access.name}
          {session.access.email ? ` · ${session.access.email}` : ""}
        </p>
      </div>
      <section className="rounded-3xl border bg-card px-4 py-5">
        <h2 className="font-heading text-2xl tracking-tight">Out of box experience</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          On shows the introduction again: your cars, the garages you visit, and how a fix is logged. Off keeps it
          closed until you turn it on.
        </p>
        <div className="mt-4">
          <OobxSwitch enabled={session.access.oobx} />
        </div>
      </section>
      <section className="rounded-3xl border bg-card px-4 py-5">
        <h2 className="font-heading text-2xl tracking-tight">Profile</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {session.access.name}
          {session.access.email ? ` · ${session.access.email}` : ""}. Deleting the profile clears your cars, garages,
          licences, and subscription on this account.
        </p>
        <div className="mt-4">
          <DeleteProfile superAdmin={session.access.superAdmin} />
        </div>
      </section>
    </div>
  );
}
