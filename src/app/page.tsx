import Link from "next/link";
import { Suspense } from "react";
import { AccessWall } from "@/components/access-wall";
import { Fallback } from "@/components/fallback";
import { readGarage } from "@/components/gate";
import { ClearSampleButton, LoadSampleButton } from "@/components/sample-controls";
import { Stamp } from "@/components/stamp";
import { VehicleForm } from "@/components/vehicle-form";
import { formatDate, formatKm, formatNaira } from "@/lib/format";
import { WORK_KIND_LABEL } from "@/lib/models";

export default function Page() {
  return (
    <Suspense fallback={<Fallback label="Loading the garage…" />}>
      <GaragePage />
    </Suspense>
  );
}

async function GaragePage() {
  const result = await readGarage();
  if (!("garage" in result)) return <AccessWall result={result} />;
  const { garage } = result;
  const year = garage.today.slice(0, 4);
  const overdue = garage.attention.filter((item) => item.tone === "overdue").length;

  return (
    <div className="flex flex-col gap-8">
      {garage.preview ? (
        <p className="rounded-2xl border bg-card px-4 py-3 text-sm">
          This is a preview copy. Records saved here stay separate from the published garage.
        </p>
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl tracking-tight md:text-5xl">Your cars</h1>
          <p className="mt-2 max-w-xl text-base leading-relaxed text-muted-foreground">
            {garage.vehicles.length === 0
              ? "Add a car, then take it to a garage when it needs work. Record the parts that were changed and the amount you paid. Licences sit beside that, with a due date and the day they expire."
              : overdue > 0
                ? `${overdue} ${overdue === 1 ? "item is" : "items are"} past a due date or already expired.`
                : garage.attention.length > 0
                  ? `${garage.attention.length} ${garage.attention.length === 1 ? "thing needs" : "things need"} attention in the next 30 days or 1,000 km.`
                  : "Nothing is due in the next 30 days, and nothing is past its date."}
          </p>
        </div>
        <VehicleForm />
      </div>

      {garage.hasSample ? (
        <aside className="flex flex-col gap-3 rounded-2xl border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-relaxed">
            The Corolla and CR-V are examples, with made-up workshops and fees, so the log is not empty.
            Remove them when you want only your own cars.
          </p>
          <ClearSampleButton />
        </aside>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Cars" value={String(garage.vehicles.length)} />
        <Stat label="Needs attention" value={String(garage.attention.length)} />
        <Stat label={`Work in ${year}`} value={formatNaira(garage.yearSpendKobo)} />
      </div>

      <section>
        <h2 className="font-heading text-2xl tracking-tight">Due and expiring</h2>
        {garage.attention.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Licence expirations, renewal dates, and the next service on each car show up here.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {garage.attention.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="flex flex-col gap-2 rounded-2xl border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{item.title}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{item.detail}</span>
                  </span>
                  <Stamp tone={item.tone}>{item.stamp}</Stamp>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-heading text-2xl tracking-tight">Cars</h2>
        {garage.vehicles.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed bg-card px-4 py-8">
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              No cars yet. Start with the one you drive, or load two example cars to see services, parts, and licences filled in.
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <VehicleForm />
              <LoadSampleButton />
            </div>
          </div>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {garage.vehicles.map((vehicle) => {
              const latest = vehicle.works[0];
              const scheduled = vehicle.works.find((work) => work.reminder);
              return (
                <li key={vehicle.id}>
                  <Link
                    href={`/vehicles/${vehicle.id}`}
                    className="block rounded-2xl border bg-card px-4 py-4 transition-colors hover:bg-accent sm:px-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {vehicle.attention ? <Stamp tone={vehicle.attention.tone}>{vehicle.attention.stamp}</Stamp> : null}
                          {vehicle.sample ? <Stamp tone="undated">Example</Stamp> : null}
                          <h3 className="font-heading text-2xl tracking-tight">{vehicle.title}</h3>
                        </div>
                        {vehicle.nickname ? (
                          <p className="mt-1 text-sm text-muted-foreground">{vehicle.spec}</p>
                        ) : null}
                        <p className="mt-2 text-sm">
                          {formatKm(vehicle.odometerKm)}
                          {latest
                            ? ` · last ${WORK_KIND_LABEL[latest.kind].toLowerCase()} ${formatDate(latest.performedOn)}`
                            : " · no work logged"}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {scheduled?.reminder ?? "No next service is set."}
                        </p>
                      </div>
                      <div className="sm:text-right">
                        {vehicle.plate ? (
                          <p className="inline-flex border-2 border-foreground/80 px-2 py-1 font-mono text-sm tracking-wider uppercase">
                            {vehicle.plate}
                          </p>
                        ) : null}
                        <p className="mt-2 font-mono text-sm">{formatNaira(vehicle.yearSpendKobo)} this year</p>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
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
