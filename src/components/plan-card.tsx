import { SubscribeForm } from "@/components/subscribe-form";
import { ANNUAL_NAIRA } from "@/lib/plan";
import type { PersonAccess } from "@/lib/billing";
import { formatDate } from "@/lib/format";

const included = [
  "Every car in your own garage",
  "Services, parts changed, and the amount paid",
  "Licences, renewal dates, and the day each one expires",
];

export function PlanCard({ access }: { access: PersonAccess }) {
  const renews = access.subscription?.status === "active" ? access.subscription.renewsOn : null;
  return (
    <section className="rounded-3xl border bg-card px-4 py-5">
      <p className="font-mono text-[0.68rem] tracking-[0.18em] text-muted-foreground uppercase">Annual plan</p>
      <p className="mt-2 font-heading text-4xl tracking-tight">
        {ANNUAL_NAIRA}
        <span className="ml-1 font-sans text-base font-medium text-muted-foreground">/ year</span>
      </p>
      <ul className="mt-4 flex flex-col gap-2 text-sm leading-relaxed">
        {included.map((item) => (
          <li key={item} className="flex gap-2">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
      {access.superAdmin ? (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Your super admin seat is included. Members pay {ANNUAL_NAIRA} for a year of the garage.
        </p>
      ) : renews ? (
        <div className="mt-4 flex flex-col gap-3">
          <p className="text-sm leading-relaxed">
            This year runs until <span className="font-medium">{formatDate(renews)}</span>. Another{" "}
            {ANNUAL_NAIRA} is added on the end of that date.
          </p>
          <SubscribeForm extend />
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          <p className="text-sm leading-relaxed text-muted-foreground">
            {access.subscription?.status === "revoked"
              ? "The last year was revoked. Subscribing starts a new year today."
              : access.subscription?.status === "expired"
                ? "The last year has ended. Subscribing starts a new one today."
                : "Subscribing opens the garage for one year from today."}
          </p>
          <SubscribeForm />
        </div>
      )}
    </section>
  );
}
