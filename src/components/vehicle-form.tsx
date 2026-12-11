"use client";

import { useState } from "react";
import { saveVehicle } from "@/lib/actions";
import { Field, FormError } from "@/components/field";
import { useSubmit } from "@/components/use-submit";
import { Button } from "@/components/ui/button";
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
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type VehicleInitial = {
  id: string;
  nickname: string;
  make: string;
  model: string;
  year: number | null;
  plate: string;
  odometerKm: number;
};

export function VehicleForm({
  initial,
  triggerLabel = "Add a car",
  triggerClassName,
}: {
  initial?: VehicleInitial;
  triggerLabel?: string;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const { pending, error, submit } = useSubmit(saveVehicle);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setTick((value) => value + 1);
        setOpen(next);
      }}
    >
      <DialogTrigger
        className={cn(buttonVariants({ variant: initial ? "outline" : "default", size: "lg" }), "h-10 px-3.5", triggerClassName)}
      >
        {triggerLabel}
      </DialogTrigger>
      <DialogContent className="max-h-[min(92dvh,860px)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{initial ? "Edit this car" : "Add a car"}</DialogTitle>
          <DialogDescription>
            Make, model, plate, and the kilometres on the odometer. The log uses that reading when a job is due by distance.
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
          <Field label="Nickname" htmlFor="nickname" hint="Optional. Something you actually call it.">
            <Input id="nickname" name="nickname" className="h-10" defaultValue={initial?.nickname ?? ""} maxLength={40} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Make" htmlFor="make">
              <Input id="make" name="make" className="h-10" required defaultValue={initial?.make ?? ""} maxLength={60} />
            </Field>
            <Field label="Model" htmlFor="model">
              <Input id="model" name="model" className="h-10" required defaultValue={initial?.model ?? ""} maxLength={60} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Year" htmlFor="year">
              <Input id="year" name="year" className="h-10" inputMode="numeric" defaultValue={initial?.year ?? ""} maxLength={4} />
            </Field>
            <Field label="Plate" htmlFor="plate">
              <Input id="plate" name="plate" className="h-10 uppercase" defaultValue={initial?.plate ?? ""} maxLength={16} />
            </Field>
            <Field label="Odometer (km)" htmlFor="odometerKm">
              <Input
                id="odometerKm"
                name="odometerKm"
                className="h-10"
                inputMode="numeric"
                required
                defaultValue={initial?.odometerKm ?? ""}
              />
            </Field>
          </div>
          <FormError message={error} />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <DialogClose className={cn(buttonVariants({ variant: "outline" }), "h-10")} type="button">
              Cancel
            </DialogClose>
            <Button type="submit" className="h-10" disabled={pending}>
              {pending ? "Saving…" : initial ? "Save car" : "Add car"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
