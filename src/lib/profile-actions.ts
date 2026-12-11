"use server";

import { refresh, revalidatePath } from "next/cache";
import { assertWriteAllowed, WriteRefused } from "@/lib/csrf";
import { withTransaction } from "@/lib/db";
import { readSession } from "@/lib/session";
import type { ActionResult } from "@/lib/actions";

export async function deleteProfile(): Promise<ActionResult> {
  try {
    await assertWriteAllowed();
    const session = await readSession();
    if (session.state !== "person") return { ok: false, error: "Sign in to delete this profile." };
    const owner = session.access.owner;
    await withTransaction(async (query) => {
      await query("delete from licences where owner = $1", [owner]);
      await query("delete from vehicles where owner = $1", [owner]);
      await query("delete from garages where owner = $1", [owner]);
      await query("delete from subscription_payments where owner = $1", [owner]);
      await query("delete from subscriptions where owner = $1", [owner]);
      await query(
        `update subscribers set examples_off = true, oobx_enabled = true where owner = $1`,
        [owner],
      );
    });
    revalidatePath("/", "layout");
    refresh();
    return { ok: true, redirectTo: "/" };
  } catch (error) {
    if (error instanceof WriteRefused) return { ok: false, error: "That request was refused." };
    console.error("delete profile failed");
    return { ok: false, error: "The profile could not be deleted. Try again." };
  }
}
