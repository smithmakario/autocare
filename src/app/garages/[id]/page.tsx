import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccessWall } from "@/components/access-wall";
import { DeleteButton } from "@/components/delete-button";
import { Fallback } from "@/components/fallback";
import { readGarage } from "@/components/gate";
import { WorkForm } from "@/components/work-form";
import { deleteGarage } from "@/lib/actions";
import { formatDate, formatNaira } from "@/lib/format";
import { listVisits, loadGaragePlace } from "@/lib/places";
import { isUuid } from "@/lib/validate";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Fallback label="Loading this garage…" />}>
      <GaragePage params={params} />
    </Suspense>
  );
}

async function GaragePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const result = await readGarage();
  if (!("garage" in result)) return <AccessWall result={result} />;
  const place = await loadGaragePlace(result.access.owner, id);
  if (!place) notFound();
  const visits = await listVisits(result.access.owner, id);
  const cars = result.garage.vehicles;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/garages" className="text-sm text-muted-foreground">
          All garages
        </Link>
        <h1 className="mt-2 font-heading text-3xl tracking-tight md:text-5xl">{place.name}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {[place.area, place.phone].filter(Boolean).join(" · ") || "Add a note when you know the area."}
        </p>
      </div>

      <section>
        <h2 className="font-heading text-2xl tracking-tight">Fix a car here</h2>
        {cars.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Add a car first, then bring it to {place.name}.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {cars.map((car) => (
              <li key={car.id} className="flex items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{car.title}</p>
                  {car.plate ? <p className="text-sm text-muted-foreground">{car.plate}</p> : null}
                </div>
                <WorkForm
                  vehicleId={car.id}
                  vehicleTitle={car.title}
                  today={result.garage.today}
                  garages={[{ id: place.id, name: place.name }]}
                  defaultGarageId={place.id}
                  triggerLabel="Fix"
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-heading text-2xl tracking-tight">Visits</h2>
        {visits.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Nothing has been logged at {place.name} yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {visits.map((visit) => (
              <li key={visit.id}>
                <Link href={`/vehicles/${visit.vehicleId}`} className="block rounded-2xl border bg-card px-4 py-3">
                  <p className="font-medium">{visit.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {visit.vehicleTitle}
                    {visit.performedOn ? ` · ${formatDate(visit.performedOn)}` : ""} · {formatNaira(visit.paidKobo)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <DeleteButton
        action={deleteGarage}
        id={place.id}
        label="Remove this garage"
        title="Remove this garage?"
        description="Past jobs stay on the cars. They just will not point at this workshop anymore."
      />
    </div>
  );
}
