import "server-only";

import { io } from "next/cache";
import { IdentityError } from "../../cursor/identity";
import { todayLagos } from "@/lib/format";
import { loadGarage } from "@/lib/garage";
import type { Garage } from "@/lib/models";
import { ownerKey, viewer } from "@/lib/viewer";

export async function readGarage(): Promise<{ garage: Garage } | { signedOut: true }> {
  await io();
  try {
    const identity = await viewer();
    const garage = await loadGarage(ownerKey(identity), todayLagos(), identity.stage === "preview");
    return { garage };
  } catch (error) {
    if (error instanceof IdentityError) return { signedOut: true };
    throw error;
  }
}
