"use client";

import { useState } from "react";
import { clearSample, loadSample } from "@/lib/actions";
import { FormError } from "@/components/field";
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
import { cn } from "@/lib/utils";

export function LoadSampleButton() {
  const { pending, error, submit } = useSubmit(loadSample);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit(new FormData());
      }}
    >
      <Button type="submit" variant="outline" className="h-10" disabled={pending}>
        {pending ? "Loading examples…" : "Load a sample garage"}
      </Button>
      <FormError message={error} />
    </form>
  );
}

export function ClearSampleButton({ redirectHome = false }: { redirectHome?: boolean }) {
  const [open, setOpen] = useState(false);
  const { pending, error, submit } = useSubmit(clearSample);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-11")}>
        Remove examples
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">Remove the example cars?</DialogTitle>
          <DialogDescription>
            The sample Corolla, CR-V, their jobs, and the example licences are deleted. Cars you added yourself stay.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(new FormData(event.currentTarget), () => setOpen(false));
          }}
        >
          {redirectHome ? <input type="hidden" name="redirect" value="home" /> : null}
          <FormError message={error} />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <DialogClose className={cn(buttonVariants({ variant: "outline" }), "h-10")} type="button">
              Keep them
            </DialogClose>
            <Button type="submit" variant="destructive" className="h-10" disabled={pending}>
              {pending ? "Removing…" : "Remove examples"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
