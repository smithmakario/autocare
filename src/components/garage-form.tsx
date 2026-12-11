"use client";

import { useState } from "react";
import { saveGarage } from "@/lib/actions";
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
import { cn } from "@/lib/utils";

export function GarageForm({
  triggerLabel = "Add a garage",
  triggerClassName,
}: {
  triggerLabel?: string;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const { pending, error, submit } = useSubmit(saveGarage);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={cn(buttonVariants({ size: "lg" }), "h-12 px-4", triggerClassName)}>
        {triggerLabel}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">Add a garage</DialogTitle>
          <DialogDescription>A workshop you can take any of your cars to.</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(new FormData(event.currentTarget), () => setOpen(false));
          }}
        >
          <Field label="Name" htmlFor="garage-name">
            <Input id="garage-name" name="name" className="h-11" required maxLength={80} placeholder="Allen Avenue Motors" />
          </Field>
          <Field label="Area" htmlFor="garage-area">
            <Input id="garage-area" name="area" className="h-11" maxLength={80} placeholder="Ikeja" />
          </Field>
          <Field label="Phone" htmlFor="garage-phone">
            <Input id="garage-phone" name="phone" className="h-11" inputMode="tel" maxLength={40} placeholder="0803 000 0000" />
          </Field>
          <div className="flex flex-col gap-2">
            <Button type="submit" className="h-12" disabled={pending}>
              {pending ? "Saving…" : "Save garage"}
            </Button>
            <DialogClose className={cn(buttonVariants({ variant: "outline" }), "h-11")}>Cancel</DialogClose>
            <FormError message={error} />
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
