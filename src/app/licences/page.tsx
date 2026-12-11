import { Suspense } from "react";
import { AccessWall } from "@/components/access-wall";
import { Fallback } from "@/components/fallback";
import { readGarage } from "@/components/gate";
import { LicenceBoard } from "@/components/licence-board";
import { LicenceForm } from "@/components/licence-form";
import { formatNaira } from "@/lib/format";

export default function Page() {
  return (
    <Suspense fallback={<Fallback label="Loading licences…" />}>
      <LicencesPage />
    </Suspense>
  );
}

async function LicencesPage() {
  const result = await readGarage();
  if (!("garage" in result)) return <AccessWall result={result} />;
  const { garage } = result;
  const vehicles = garage.vehicles.map((vehicle) => ({ id: vehicle.id, title: vehicle.title }));
  const attention = garage.licences.filter((licence) => licence.tone === "overdue" || licence.tone === "soon").length;

  return (
    <div className="flex flex-col gap-8">
      {garage.preview ? (
        <p className="rounded-2xl border bg-card px-4 py-3 text-sm">
          This is a preview copy. Records saved here stay separate from the published garage.
        </p>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl tracking-tight md:text-5xl">Licences</h1>
          <p className="mt-2 max-w-xl text-base leading-relaxed text-muted-foreground">
            {garage.licences.length === 0
              ? "Vehicle licences, roadworthiness, insurance, and a driving licence. Each one can carry a due date, the day it expires, and what you paid."
              : attention > 0
                ? `${attention} ${attention === 1 ? "document needs" : "documents need"} a look. Due is the renewal. Expires is the day it lapses.`
                : "Nothing is due in the next 30 days, and nothing has expired."}
          </p>
        </div>
        <LicenceForm vehicles={vehicles} />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bg-card px-4 py-3">
          <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">On file</p>
          <p className="mt-1 font-mono text-2xl">{garage.licences.length}</p>
        </div>
        <div className="rounded-2xl border bg-card px-4 py-3">
          <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">Needs a look</p>
          <p className="mt-1 font-mono text-2xl">{attention}</p>
        </div>
        <div className="rounded-2xl border bg-card px-4 py-3">
          <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">Fees recorded</p>
          <p className="mt-1 font-mono text-2xl">{formatNaira(garage.licenceSpendKobo)}</p>
        </div>
      </div>
      {garage.licences.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card px-4 py-8">
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Add the papers that expire, even if they are not tied to one car. A driving licence belongs here too.
          </p>
        </div>
      ) : (
        <LicenceBoard licences={garage.licences} vehicles={vehicles} />
      )}
    </div>
  );
}
