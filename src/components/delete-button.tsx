"use client";

import { useState } from "react";
import type { ActionResult } from "@/lib/actions";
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

export function DeleteButton({
  action,
  id,
  label = "Remove",
  title,
  description,
}: {
  action: (formData: FormData) => Promise<ActionResult>;
  id: string;
  label?: string;
  title: string;
  description: string;
}) {
  const [open, setOpen] = useState(false);
  const { pending, error, submit } = useSubmit(action);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-11 text-destructive")}>
        {label}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(new FormData(event.currentTarget), () => setOpen(false));
          }}
        >
          <input type="hidden" name="id" value={id} />
          <FormError message={error} />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <DialogClose className={cn(buttonVariants({ variant: "outline" }), "h-10")} type="button">
              Keep it
            </DialogClose>
            <Button type="submit" variant="destructive" className="h-10" disabled={pending}>
              {pending ? "Removing…" : "Remove"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
