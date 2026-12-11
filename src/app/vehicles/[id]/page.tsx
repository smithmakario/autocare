import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccessWall } from "@/components/access-wall";
import { DeleteButton } from "@/components/delete-button";
import { Fallback } from "@/components/fallback";
import { readGarage } from "@/components/gate";
import { LicenceForm } from "@/components/licence-form";
import { ClearSampleButton } from "@/components/sample-controls";
import { Stamp } from "@/components/stamp";
import { VehicleForm } from "@/components/vehicle-form";
import { WorkForm } from "@/components/work-form";
import { deleteVehicle, deleteWork } from "@/lib/actions";
import { formatDate, formatKm, formatNaira, formatNairaInput, formatQuantity } from "@/lib/format";
import { WORK_KIND_LABEL, type WorkView } from "@/lib/models";
import { listGarages } from "@/lib/places";
import { isUuid } from "@/lib/validate";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Fallback label="Loading this car…" />}>
      <VehiclePage params={params} />
    </Suspense>
  );
}

async function VehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const result = await readGarage();
  if (!("garage" in result)) return <AccessWall result={result} />;
  const vehicle = result.garage.vehicles.find((item) => item.id === id);
  if (!vehicle) notFound();
  const { garage } = result;
  const year = garage.today.slice(0, 4);
  const vehicles = garage.vehicles.map((item) => ({ id: item.id, title: item.title }));
  const garages = (await listGarages(result.access.owner)).map((garagePlace) => ({
    id: garagePlace.id,
    name: garagePlace.name,
  }));

  return (
    <div className="flex flex-col gap-8">
      <p>
        <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
          Back to the garage
        </Link>
      </p>
      {garage.preview ? (
        <p className="rounded-2xl border bg-card px-4 py-3 text-sm">
          This is a preview copy. Records saved here stay separate from the published garage.
        </p>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {vehicle.attention ? <Stamp tone={vehicle.attention.tone}>{vehicle.attention.stamp}</Stamp> : null}
            {vehicle.sample ? <Stamp tone="undated">Example</Stamp> : null}
          </div>
          <h1 className="mt-2 font-heading text-3xl tracking-tight md:text-5xl">{vehicle.title}</h1>
          <p className="mt-2 text-muted-foreground">
            {vehicle.nickname ? `${vehicle.spec} · ` : ""}
            {formatKm(vehicle.odometerKm)}
            {vehicle.plate ? ` · ${vehicle.plate}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <WorkForm vehicleId={vehicle.id} vehicleTitle={vehicle.title} today={garage.today} garages={garages} />
          <VehicleForm
            initial={{
              id: vehicle.id,
              nickname: vehicle.nickname,
              make: vehicle.make,
              model: vehicle.model,
              year: vehicle.year,
              plate: vehicle.plate,
              odometerKm: vehicle.odometerKm,
            }}
            triggerLabel="Edit car"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bg-card px-4 py-3">
          <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">Work in {year}</p>
          <p className="mt-1 font-mono text-2xl">{formatNaira(vehicle.yearSpendKobo)}</p>
        </div>
        <div className="rounded-2xl border bg-card px-4 py-3">
          <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">Work on record</p>
          <p className="mt-1 font-mono text-2xl">{formatNaira(vehicle.lifetimeSpendKobo)}</p>
        </div>
        <div className="rounded-2xl border bg-card px-4 py-3">
          <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">Jobs logged</p>
          <p className="mt-1 font-mono text-2xl">{vehicle.works.length}</p>
        </div>
      </div>

      <section>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-heading text-2xl tracking-tight">Licences on this car</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Renewal due dates and the day each document expires.{" "}
              <Link href="/licences" className="underline underline-offset-4">
                All licences
              </Link>
            </p>
          </div>
          <LicenceForm vehicles={vehicles} defaultVehicleId={vehicle.id} triggerLabel="Add a licence" />
        </div>
        {vehicle.licences.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No licence is tied to this car yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {vehicle.licences.map((licence) => (
              <li key={licence.id}>
                <Link
                  href={`/licences#licence-${licence.id}`}
                  className="flex flex-col gap-1 rounded-2xl border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span>
                    <span className="font-medium">{licence.name}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{licence.detail}</span>
                  </span>
                  <Stamp tone={licence.tone}>{licence.stamp}</Stamp>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-heading text-2xl tracking-tight">Work log</h2>
        {vehicle.works.length === 0 ? (
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
            Nothing logged yet. A service, a repair, or a parts run — record the date, what changed, and the amount paid.
          </p>
        ) : (
          <ol className="mt-2 divide-y border-y">
            {vehicle.works.map((work) => (
              <li key={work.id} id={`work-${work.id}`} className="scroll-mt-24 py-5">
                <WorkEntry work={work} vehicleTitle={vehicle.title} today={garage.today} garages={garages} />
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="flex flex-wrap gap-2 border-t pt-4">
        {vehicle.sample ? <ClearSampleButton redirectHome /> : null}
        <DeleteButton
          action={deleteVehicle}
          id={vehicle.id}
          label="Remove car"
          title="Remove this car?"
          description="The service history goes with it, and so do licences tied to this car. A driver's licence that is not tied to a car stays."
        />
      </div>
    </div>
  );
}

function WorkEntry({
  work,
  vehicleTitle,
  today,
  garages,
}: {
  work: WorkView;
  vehicleTitle: string;
  today: string;
  garages: Array<{ id: string; name: string }>;
}) {
  const partsTotal = work.parts.reduce((sum, part) => sum + part.amountKobo, 0);
  return (
    <article>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="stamp text-foreground">{WORK_KIND_LABEL[work.kind]}</span>
            <h3 className="font-heading text-2xl tracking-tight">{work.title}</h3>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDate(work.performedOn)}
            {work.shop ? ` · ${work.shop}` : ""}
            {work.odometerKm != null ? ` · ${formatKm(work.odometerKm)}` : ""}
          </p>
        </div>
        <p className="font-mono text-xl">{formatNaira(work.paidKobo)}</p>
      </div>
      {work.parts.length > 0 || work.laborKobo > 0 ? (
        <ul className="mt-3 max-w-lg text-sm">
          {work.parts.map((part) => (
            <li key={part.id} className="flex justify-between gap-4 border-b border-dashed py-1.5">
              <span>
                {part.name}{" "}
                <span className="text-muted-foreground">× {formatQuantity(part.quantity)}</span>
              </span>
              <span className="font-mono">{formatNaira(part.amountKobo)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-4 py-1.5">
            <span>Labour</span>
            <span className="font-mono">{formatNaira(work.laborKobo)}</span>
          </li>
          {partsTotal + work.laborKobo !== work.paidKobo ? (
            <li className="flex justify-between gap-4 py-1.5 text-muted-foreground">
              <span>Parts and labour</span>
              <span className="font-mono">{formatNaira(partsTotal + work.laborKobo)}</span>
            </li>
          ) : null}
        </ul>
      ) : null}
      {work.notes ? <p className="mt-3 max-w-prose text-sm whitespace-pre-wrap">{work.notes}</p> : null}
      {scheduleLine(work) ? (
        <p className="mt-3 text-sm text-muted-foreground">{scheduleLine(work)}</p>
      ) : null}
      <div className="mt-3 flex gap-1">
        <WorkForm
          vehicleId={work.vehicleId}
          vehicleTitle={vehicleTitle}
          today={today}
          initial={{
            id: work.id,
            kind: work.kind,
            title: work.title,
            performedOn: work.performedOn,
            odometerKm: work.odometerKm,
            shop: work.shop,
            garageId: work.garageId,
            laborKobo: work.laborKobo,
            paidKobo: work.paidKobo,
            notes: work.notes,
            nextDueOn: work.nextDueOn,
            nextDueKm: work.nextDueKm,
            parts: work.parts.map((part) => ({
              name: part.name,
              quantity: Number.isInteger(part.quantity) ? String(part.quantity) : String(part.quantity),
              amount: formatNairaInput(part.amountKobo),
            })),
          }}
          garages={garages}
        />
        <DeleteButton
          action={deleteWork}
          id={work.id}
          title="Remove this job?"
          description="The parts and the amount paid on this job leave the log. The car stays, and its odometer is left as it is."
        />
      </div>
    </article>
  );
}

function scheduleLine(work: WorkView): string | null {
  if (work.reminder) return work.reminder;
  if (!work.nextDueOn && work.nextDueKm == null) return null;
  const bits = [
    work.nextDueOn ? formatDate(work.nextDueOn) : null,
    work.nextDueKm != null ? formatKm(work.nextDueKm) : null,
  ].filter(Boolean);
  return `Next due was set to ${bits.join(" or ")}.`;
}
