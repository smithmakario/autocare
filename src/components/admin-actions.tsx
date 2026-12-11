"use client";

import { demoteAdmin, grantYear, promoteAdmin, revokeSubscription } from "@/lib/billing-actions";
import { FormError } from "@/components/field";
import { useSubmit } from "@/components/use-submit";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/actions";
import { ANNUAL_NAIRA } from "@/lib/plan";

function RowAction({
  action,
  owner,
  label,
  variant = "outline",
  confirm,
}: {
  action: (formData: FormData) => Promise<ActionResult>;
  owner: string;
  label: string;
  variant?: "outline" | "destructive" | "default";
  confirm?: string;
}) {
  const { pending, error, submit } = useSubmit(action);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const formData = new FormData();
        formData.set("owner", owner);
        void submit(formData);
      }}
    >
      <Button type="submit" variant={variant} className="h-11 w-full" disabled={pending}>
        {pending ? "Saving…" : label}
      </Button>
      <FormError message={error} />
    </form>
  );
}

export function AdminActions({
  owner,
  active,
  superAdmin,
  founding,
  self,
}: {
  owner: string;
  active: boolean;
  superAdmin: boolean;
  founding: boolean;
  self: boolean;
}) {
  return (
    <div className="mt-3 grid grid-cols-1 gap-2">
      <RowAction action={grantYear} owner={owner} label={active ? `Add a year · ${ANNUAL_NAIRA}` : `Record ${ANNUAL_NAIRA}`} />
      {active ? (
        <RowAction
          action={revokeSubscription}
          owner={owner}
          label="Revoke this year"
          variant="destructive"
          confirm="Revoke this subscription now?"
        />
      ) : null}
      {superAdmin && !self && !founding ? (
        <RowAction action={demoteAdmin} owner={owner} label="Remove super admin" variant="destructive" />
      ) : null}
      {!superAdmin ? <RowAction action={promoteAdmin} owner={owner} label="Make super admin" /> : null}
    </div>
  );
}
