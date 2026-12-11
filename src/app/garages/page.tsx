import Link from "next/link";
import { Suspense } from "react";
import { AccessWall } from "@/components/access-wall";
import { Fallback } from "@/components/fallback";
import { GarageForm } from "@/components/garage-form";
import { readGarage } from "@/components/gate";
import { listGarages } from "@/lib/places";

export default function Page() {
  return (
    <Suspense fallback={<Fallback label="Loading garages…" />}>
      <GaragesPage />
    </Suspense>
  );
}

async function GaragesPage() {
  const result = await readGarage();
  if (!("garage" in result)) return <AccessWall result={result} />;
  const places = await listGarages(result.access.owner);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="font-heading text-3xl tracking-tight md:text-5xl">Garages</h1>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            Workshops you visit. Open one, then choose which of your cars to fix there.
          </p>
        </div>
        <GarageForm triggerClassName="w-full md:w-auto" />
      </div>
      {places.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card px-4 py-8">
          <p className="text-sm leading-relaxed text-muted-foreground">
            No garages yet. Add the workshop you already use, then take any car in.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {places.map((place) => (
            <li key={place.id}>
              <Link href={`/garages/${place.id}`} className="block rounded-2xl border bg-card px-4 py-4">
                <h2 className="font-heading text-2xl tracking-tight">{place.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {[place.area, place.phone].filter(Boolean).join(" · ") || "No area yet"}
                </p>
                <p className="mt-2 text-sm">
                  {place.visits === 0 ? "No visits yet" : `${place.visits} ${place.visits === 1 ? "visit" : "visits"}`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
