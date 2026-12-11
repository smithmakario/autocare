"use client";

import { useState } from "react";
import { deleteProfile } from "@/lib/profile-actions";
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

export function DeleteProfile({ superAdmin }: { superAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const { pending, error, submit } = useSubmit(deleteProfile);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={cn(buttonVariants({ variant: "destructive" }), "h-12 w-full")}>
        Delete profile
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">Delete this profile?</DialogTitle>
          <DialogDescription>
            This removes your cars, the jobs and parts on them, your licences, the garages you added, and your
            subscription. It cannot be undone.
            {superAdmin
              ? " Your super admin seat returns the next time you open the studio, because it follows your sign-in."
              : " Signing in again starts an empty profile."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(new FormData(), () => setOpen(false));
          }}
        >
          <FormError message={error} />
          <Button type="submit" variant="destructive" className="h-12" disabled={pending}>
            {pending ? "Deleting…" : "Delete profile"}
          </Button>
          <DialogClose className={cn(buttonVariants({ variant: "outline" }), "h-12")} type="button">
            Keep my profile
          </DialogClose>
        </form>
      </DialogContent>
    </Dialog>
  );
}
