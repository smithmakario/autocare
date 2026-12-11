"use client";

import { useState } from "react";
import { saveLicence } from "@/lib/actions";
import { controlClass, Field, FormError } from "@/components/field";
import { useSubmit } from "@/components/use-submit";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatNairaInput } from "@/lib/format";
import { LICENCE_KIND_LABEL, type LicenceKind } from "@/lib/models";
import { cn } from "@/lib/utils";

export type LicenceInitial = {
  id: string;
  vehicleId: string | null;
  kind: LicenceKind;
  name: string;
  referenceNo: string;
  issuer: string;
  issuedOn: string | null;
  dueOn: string | null;
  expiresOn: string | null;
  paidKobo: number;
  notes: string;
};

const kinds = Object.entries(LICENCE_KIND_LABEL) as Array<[LicenceKind, string]>;

export function LicenceForm({
  vehicles,
  initial,
  defaultVehicleId,
  triggerLabel = "Add a licence",
}: {
  vehicles: Array<{ id: string; title: string }>;
  initial?: LicenceInitial;
  defaultVehicleId?: string | null;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const { pending, error, submit } = useSubmit(saveLicence);
  const selectedVehicle = initial?.vehicleId ?? defaultVehicleId ?? "none";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setTick((value) => value + 1);
        setOpen(next);
      }}
    >
      <DialogTrigger
        className={cn(
          buttonVariants({ variant: initial ? "outline" : "default", size: initial ? "sm" : "lg" }),
          initial ? "h-11" : "h-11 px-3.5",
        )}
      >
        {initial ? "Edit" : triggerLabel}
      </DialogTrigger>
      <DialogContent className="max-h-[min(92dvh,880px)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">
            {initial ? "Edit this licence" : "Add a licence"}
          </DialogTitle>
          <DialogDescription>
            Due date is when you should renew or pay. Expiration is the day the document actually lapses. Either one is enough to track it.
          </DialogDescription>
        </DialogHeader>
        <form
          key={tick}
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(new FormData(event.currentTarget), () => setOpen(false));
          }}
        >
          {initial ? <input type="hidden" name="id" value={initial.id} /> : null}
          <Field label="Name" htmlFor={`licence-name-${initial?.id ?? "new"}`}>
            <Input
              id={`licence-name-${initial?.id ?? "new"}`}
              name="name"
              className="h-10"
              required
              maxLength={80}
              defaultValue={initial?.name ?? ""}
              placeholder="Vehicle licence, third-party insurance"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kind" htmlFor={`licence-kind-${initial?.id ?? "new"}`}>
              <select
                id={`licence-kind-${initial?.id ?? "new"}`}
                name="kind"
                className={controlClass}
                defaultValue={initial?.kind ?? "registration"}
              >
                {kinds.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Applies to" htmlFor={`licence-car-${initial?.id ?? "new"}`}>
              <select
                id={`licence-car-${initial?.id ?? "new"}`}
                name="vehicleId"
                className={controlClass}
                defaultValue={selectedVehicle ?? "none"}
              >
                <option value="none">Not tied to one car</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.title}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Reference" htmlFor={`licence-ref-${initial?.id ?? "new"}`}>
              <Input
                id={`licence-ref-${initial?.id ?? "new"}`}
                name="referenceNo"
                className="h-10"
                maxLength={40}
                defaultValue={initial?.referenceNo ?? ""}
              />
            </Field>
            <Field label="Issuer" htmlFor={`licence-issuer-${initial?.id ?? "new"}`}>
              <Input
                id={`licence-issuer-${initial?.id ?? "new"}`}
                name="issuer"
                className="h-10"
                maxLength={80}
                defaultValue={initial?.issuer ?? ""}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Issued" htmlFor={`licence-issued-${initial?.id ?? "new"}`}>
              <Input
                id={`licence-issued-${initial?.id ?? "new"}`}
                name="issuedOn"
                type="date"
                className="h-10"
                defaultValue={initial?.issuedOn ?? ""}
              />
            </Field>
            <Field label="Due" htmlFor={`licence-due-${initial?.id ?? "new"}`}>
              <Input
                id={`licence-due-${initial?.id ?? "new"}`}
                name="dueOn"
                type="date"
                className="h-10"
                defaultValue={initial?.dueOn ?? ""}
              />
            </Field>
            <Field label="Expires" htmlFor={`licence-exp-${initial?.id ?? "new"}`}>
              <Input
                id={`licence-exp-${initial?.id ?? "new"}`}
                name="expiresOn"
                type="date"
                className="h-10"
                defaultValue={initial?.expiresOn ?? ""}
              />
            </Field>
          </div>
          <Field label="Amount paid (₦)" htmlFor={`licence-paid-${initial?.id ?? "new"}`} hint="Leave at 0 if you have not paid yet.">
            <Input
              id={`licence-paid-${initial?.id ?? "new"}`}
              name="paid"
              className="h-10"
              inputMode="decimal"
              defaultValue={initial ? formatNairaInput(initial.paidKobo) : ""}
            />
          </Field>
          <Field label="Notes" htmlFor={`licence-notes-${initial?.id ?? "new"}`}>
            <Textarea
              id={`licence-notes-${initial?.id ?? "new"}`}
              name="notes"
              rows={3}
              maxLength={2000}
              defaultValue={initial?.notes ?? ""}
            />
          </Field>
          <FormError message={error} />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <DialogClose className={cn(buttonVariants({ variant: "outline" }), "h-10")} type="button">
              Cancel
            </DialogClose>
            <Button type="submit" className="h-10" disabled={pending}>
              {pending ? "Saving…" : initial ? "Save licence" : "Add licence"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
