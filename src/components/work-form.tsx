"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { saveWork } from "@/lib/actions";
import { Field, FormError } from "@/components/field";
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
import { formatNaira, formatNairaInput, parseNaira } from "@/lib/format";
import type { WorkKind } from "@/lib/models";
import { cn } from "@/lib/utils";

type PartDraft = { name: string; quantity: string; amount: string };

export type WorkInitial = {
  id: string;
  kind: WorkKind;
  title: string;
  performedOn: string;
  odometerKm: number | null;
  shop: string;
  garageId: string | null;
  laborKobo: number;
  paidKobo: number;
  notes: string;
  nextDueOn: string | null;
  nextDueKm: number | null;
  parts: PartDraft[];
};

const kinds: Array<{ value: WorkKind; label: string; hint: string }> = [
  { value: "service", label: "Service", hint: "Scheduled work" },
  { value: "repair", label: "Repair", hint: "Something failed" },
  { value: "parts", label: "Parts", hint: "Parts you bought" },
];

const blankPart = (): PartDraft => ({ name: "", quantity: "1", amount: "" });

export function WorkForm({
  vehicleId,
  vehicleTitle,
  today,
  initial,
  garages = [],
  defaultGarageId = "",
  triggerLabel,
}: {
  vehicleId: string;
  vehicleTitle: string;
  today: string;
  initial?: WorkInitial;
  garages?: Array<{ id: string; name: string }>;
  defaultGarageId?: string;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [garageId, setGarageId] = useState(initial?.garageId ?? defaultGarageId);
  const [kind, setKind] = useState<WorkKind>(initial?.kind ?? "service");
  const [parts, setParts] = useState<PartDraft[]>(initial?.parts.length ? initial.parts : [blankPart()]);
  const [labor, setLabor] = useState(initial ? formatNairaInput(initial.laborKobo) : "");
  const [paid, setPaid] = useState(initial ? formatNairaInput(initial.paidKobo) : "");
  const [paidTouched, setPaidTouched] = useState(Boolean(initial));
  const { pending, error, submit } = useSubmit(saveWork);

  const partsAndLabour = useMemo(() => {
    const labourKobo = parseNaira(labor) ?? 0;
    const partsKobo = parts.reduce((sum, part) => sum + (parseNaira(part.amount) ?? 0), 0);
    return labourKobo + partsKobo;
  }, [labor, parts]);

  function reset() {
    setGarageId(initial?.garageId ?? defaultGarageId);
    setKind(initial?.kind ?? "service");
    setParts(initial?.parts.length ? initial.parts.map((part) => ({ ...part })) : [blankPart()]);
    setLabor(initial ? formatNairaInput(initial.laborKobo) : "");
    setPaid(initial ? formatNairaInput(initial.paidKobo) : "");
    setPaidTouched(Boolean(initial));
  }

  const shownPaid = paidTouched ? paid : formatNairaInput(partsAndLabour);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) reset();
        setOpen(next);
      }}
    >
      <DialogTrigger
        className={cn(
          buttonVariants({ variant: initial ? "outline" : "default", size: initial ? "sm" : "lg" }),
          initial ? "h-11" : "h-11 px-3.5",
        )}
      >
        {triggerLabel ?? (initial ? "Edit" : "Log work")}
      </DialogTrigger>
      <DialogContent className="max-h-[min(92dvh,900px)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{initial ? "Edit this job" : "Log work"}</DialogTitle>
          <DialogDescription>
            {vehicleTitle}. List each part that was changed and what it cost, then the amount you actually paid.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            data.set("kind", kind);
            data.set("parts", JSON.stringify(parts));
            data.set("labor", labor);
            data.set("paid", shownPaid);
            void submit(data, () => setOpen(false));
          }}
        >
          <input type="hidden" name="vehicleId" value={vehicleId} />
          {initial ? <input type="hidden" name="id" value={initial.id} /> : null}
          <fieldset>
            <legend className="text-sm font-medium">Kind of work</legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {kinds.map((item) => (
                <label
                  key={item.value}
                  className={cn(
                    "cursor-pointer rounded-lg border px-2 py-2 text-center",
                    kind === item.value ? "border-primary bg-primary text-primary-foreground" : "bg-card",
                  )}
                >
                  <input
                    type="radio"
                    name="kind-ui"
                    value={item.value}
                    checked={kind === item.value}
                    onChange={() => setKind(item.value)}
                    className="sr-only"
                  />
                  <span className="block text-sm font-medium">{item.label}</span>
                  <span className={cn("mt-0.5 block text-[0.7rem]", kind === item.value ? "text-primary-foreground/80" : "text-muted-foreground")}>
                    {item.hint}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="What was done" htmlFor={`title-${initial?.id ?? "new"}`}>
            <Input
              id={`title-${initial?.id ?? "new"}`}
              name="title"
              className="h-10"
              required
              maxLength={120}
              defaultValue={initial?.title ?? ""}
              placeholder="Major service, front brakes, wiper blades"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date" htmlFor={`performed-${initial?.id ?? "new"}`}>
              <Input
                id={`performed-${initial?.id ?? "new"}`}
                name="performedOn"
                type="date"
                className="h-10"
                required
                defaultValue={initial?.performedOn ?? today}
              />
            </Field>
            <Field label="Odometer (km)" htmlFor={`odo-${initial?.id ?? "new"}`} hint="A higher reading updates the car.">
              <Input
                id={`odo-${initial?.id ?? "new"}`}
                name="odometerKm"
                className="h-10"
                inputMode="numeric"
                defaultValue={initial?.odometerKm ?? ""}
              />
            </Field>
          </div>
          <Field label="Garage" htmlFor={`garage-${initial?.id ?? vehicleId}`} hint="The workshop doing this job.">
            {garages.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Add a garage first, then bring this car in.{" "}
                <Link href="/garages" className="font-medium text-primary">
                  Your garages
                </Link>
              </p>
            ) : (
              <select
                id={`garage-${initial?.id ?? vehicleId}`}
                name="garageId"
                value={garageId ?? ""}
                onChange={(event) => setGarageId(event.target.value)}
                className="h-11 w-full rounded-lg border bg-card px-3 text-base"
              >
                <option value="">Choose a garage</option>
                {garages.map((garage) => (
                  <option key={garage.id} value={garage.id}>
                    {garage.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <input type="hidden" name="shop" value={garages.find((garage) => garage.id === garageId)?.name ?? initial?.shop ?? ""} />
          <div className="rounded-xl border bg-muted/40 p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium">Parts changed</p>
              <button
                type="button"
                className="text-sm font-medium text-primary"
                onClick={() => setParts((rows) => [...rows, blankPart()])}
              >
                Add a part
              </button>
            </div>
            <div className="mt-3 flex flex-col gap-3">
              {parts.map((part, index) => (
                <div key={index} className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_4.5rem_6.5rem_auto]">
                  <Input
                    aria-label={`Part ${index + 1} name`}
                    className="col-span-2 h-10 sm:col-span-1"
                    placeholder="Oil filter"
                    maxLength={80}
                    value={part.name}
                    onChange={(event) => updatePart(setParts, index, { name: event.target.value })}
                  />
                  <Input
                    aria-label={`Part ${index + 1} quantity`}
                    className="h-10"
                    inputMode="decimal"
                    value={part.quantity}
                    onChange={(event) => updatePart(setParts, index, { quantity: event.target.value })}
                  />
                  <Input
                    aria-label={`Part ${index + 1} amount in naira`}
                    className="h-10"
                    inputMode="decimal"
                    placeholder="₦"
                    value={part.amount}
                    onChange={(event) => updatePart(setParts, index, { amount: event.target.value })}
                  />
                  <button
                    type="button"
                    className="h-10 px-2 text-sm text-muted-foreground"
                    onClick={() => setParts((rows) => rows.filter((_, row) => row !== index))}
                    aria-label={`Remove part ${index + 1}`}
                  >
                    Remove
                  </button>
                </div>
              ))}
              {parts.length === 0 ? (
                <p className="text-sm text-muted-foreground">No parts on this job. Labour can stand on its own.</p>
              ) : (
                <p className="text-xs text-muted-foreground">Quantity, then the amount paid for that line, in naira.</p>
              )}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Labour (₦)" htmlFor={`labor-${initial?.id ?? "new"}`}>
              <Input
                id={`labor-${initial?.id ?? "new"}`}
                className="h-10"
                inputMode="decimal"
                value={labor}
                onChange={(event) => setLabor(event.target.value)}
              />
            </Field>
            <Field
              label="Amount paid (₦)"
              htmlFor={`paid-${initial?.id ?? "new"}`}
              hint={`Parts and labour come to ${formatNaira(partsAndLabour)}. Change this if you paid a different total.`}
            >
              <Input
                id={`paid-${initial?.id ?? "new"}`}
                className="h-10"
                inputMode="decimal"
                value={shownPaid}
                onChange={(event) => {
                  setPaidTouched(true);
                  setPaid(event.target.value);
                }}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Next due date" htmlFor={`due-${initial?.id ?? "new"}`}>
              <Input
                id={`due-${initial?.id ?? "new"}`}
                name="nextDueOn"
                type="date"
                className="h-10"
                defaultValue={initial?.nextDueOn ?? ""}
              />
            </Field>
            <Field label="Next due (km)" htmlFor={`duekm-${initial?.id ?? "new"}`}>
              <Input
                id={`duekm-${initial?.id ?? "new"}`}
                name="nextDueKm"
                className="h-10"
                inputMode="numeric"
                defaultValue={initial?.nextDueKm ?? ""}
              />
            </Field>
          </div>
          <Field label="Notes" htmlFor={`notes-${initial?.id ?? "new"}`}>
            <Textarea
              id={`notes-${initial?.id ?? "new"}`}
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
              {pending ? "Saving…" : initial ? "Save job" : "Save job"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function updatePart(
  setParts: React.Dispatch<React.SetStateAction<PartDraft[]>>,
  index: number,
  patch: Partial<PartDraft>,
) {
  setParts((rows) => rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)));
}
