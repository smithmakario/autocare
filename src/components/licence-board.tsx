"use client";

import { useState } from "react";
import { deleteLicence } from "@/lib/actions";
import { DeleteButton } from "@/components/delete-button";
import { LicenceForm, type LicenceInitial } from "@/components/licence-form";
import { Stamp } from "@/components/stamp";
import { formatDate, formatNaira } from "@/lib/format";
import { LICENCE_KIND_LABEL, type LicenceView } from "@/lib/models";
import { cn } from "@/lib/utils";

type Filter = "all" | "attention" | "current";

export function LicenceBoard({
  licences,
  vehicles,
}: {
  licences: LicenceView[];
  vehicles: Array<{ id: string; title: string }>;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const visible = licences.filter((licence) => {
    if (filter === "current") return licence.tone === "current";
    if (filter === "attention") return licence.tone !== "current";
    return true;
  });

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter licences">
        {(
          [
            ["all", "All"],
            ["attention", "Needs a look"],
            ["current", "Current"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={filter === id}
            onClick={() => setFilter(id)}
            className={cn(
              "h-11 rounded-lg px-3 text-sm",
              filter === id ? "bg-primary text-primary-foreground" : "bg-card ring-1 ring-border",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">Nothing in this group.</p>
      ) : (
        <ul className="mt-4 divide-y border-y">
          {visible.map((licence) => (
            <li key={licence.id} id={`licence-${licence.id}`} className="scroll-mt-24 py-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Stamp tone={licence.tone}>{licence.stamp}</Stamp>
                    <h2 className="font-heading text-2xl tracking-tight">{licence.name}</h2>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {LICENCE_KIND_LABEL[licence.kind]} · {licence.vehicleLabel}
                    {licence.issuer ? ` · ${licence.issuer}` : ""}
                  </p>
                  <p className="mt-2 text-sm">{licence.detail}</p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    {licence.referenceNo ? licence.referenceNo : "No reference"}
                    {licence.issuedOn ? ` · issued ${formatDate(licence.issuedOn)}` : ""}
                  </p>
                  {licence.notes ? (
                    <p className="mt-2 max-w-prose text-sm whitespace-pre-wrap text-muted-foreground">{licence.notes}</p>
                  ) : null}
                </div>
                <p className="font-mono text-lg sm:text-right">{formatNaira(licence.paidKobo)}</p>
              </div>
              <div className="mt-3 flex gap-1">
                <LicenceForm vehicles={vehicles} initial={toInitial(licence)} />
                <DeleteButton
                  action={deleteLicence}
                  id={licence.id}
                  title="Remove this licence?"
                  description="The due date and the amount paid on it leave the log."
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function toInitial(licence: LicenceView): LicenceInitial {
  return {
    id: licence.id,
    vehicleId: licence.vehicleId,
    kind: licence.kind,
    name: licence.name,
    referenceNo: licence.referenceNo,
    issuer: licence.issuer,
    issuedOn: licence.issuedOn,
    dueOn: licence.dueOn,
    expiresOn: licence.expiresOn,
    paidKobo: licence.paidKobo,
    notes: licence.notes,
  };
}
