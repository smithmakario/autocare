"use client";

import { subscribeAnnual } from "@/lib/billing-actions";
import { FormError } from "@/components/field";
import { useSubmit } from "@/components/use-submit";
import { Button } from "@/components/ui/button";
import { ANNUAL_NAIRA } from "@/lib/plan";

export function SubscribeForm({ extend = false }: { extend?: boolean }) {
  const { pending, error, submit } = useSubmit(subscribeAnnual);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit(new FormData());
      }}
      className="flex flex-col gap-2"
    >
      <Button type="submit" className="h-12 w-full text-base" disabled={pending}>
        {pending ? "Recording…" : extend ? `Add another year · ${ANNUAL_NAIRA}` : `Subscribe · ${ANNUAL_NAIRA} a year`}
      </Button>
      <FormError message={error} />
    </form>
  );
}
