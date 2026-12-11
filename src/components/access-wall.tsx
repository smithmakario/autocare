import { PlanCard } from "@/components/plan-card";
import { SignedOut } from "@/components/signed-out";
import type { PersonAccess } from "@/lib/billing";

export function Paywall({ access }: { access: PersonAccess }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-heading text-3xl tracking-tight md:text-5xl">Subscribe to open the garage</h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          Bay Ledger is {access.preview ? "in preview, and " : ""}a yearly subscription. {access.name}, your cars,
          parts, and licences stay on this account after you subscribe.
        </p>
      </div>
      <PlanCard access={access} />
    </div>
  );
}

export function AutomatedNotice() {
  return (
    <section className="py-6">
      <h1 className="font-heading text-3xl tracking-tight">A person subscribes</h1>
      <p className="mt-3 text-base leading-relaxed text-muted-foreground">
        This call is an API key. The garage opens for a signed-in person with an active year.
      </p>
    </section>
  );
}

export function AccessWall({
  result,
}: {
  result: { signedOut: true } | { automated: true } | { needsPlan: PersonAccess };
}) {
  if ("signedOut" in result) return <SignedOut />;
  if ("automated" in result) return <AutomatedNotice />;
  return <Paywall access={result.needsPlan} />;
}
