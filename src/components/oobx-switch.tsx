"use client";

import { setOobx } from "@/lib/billing-actions";
import { FormError } from "@/components/field";
import { useSubmit } from "@/components/use-submit";
import { cn } from "@/lib/utils";

export function OobxSwitch({ enabled }: { enabled: boolean }) {
  const { pending, error, submit } = useSubmit(setOobx);

  function choose(on: boolean) {
    if (on === enabled || pending) return;
    const formData = new FormData();
    formData.set("enabled", on ? "1" : "0");
    void submit(formData);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Out of box experience">
        <button
          type="button"
          aria-pressed={enabled}
          disabled={pending}
          onClick={() => choose(true)}
          className={cn(
            "h-12 rounded-xl border text-sm font-medium",
            enabled ? "border-primary bg-primary text-primary-foreground" : "bg-card",
          )}
        >
          On
        </button>
        <button
          type="button"
          aria-pressed={!enabled}
          disabled={pending}
          onClick={() => choose(false)}
          className={cn(
            "h-12 rounded-xl border text-sm font-medium",
            !enabled ? "border-primary bg-primary text-primary-foreground" : "bg-card",
          )}
        >
          Off
        </button>
      </div>
      <FormError message={error} />
    </div>
  );
}
