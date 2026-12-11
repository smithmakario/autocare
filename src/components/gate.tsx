import "server-only";

import { io } from "next/cache";
import { IdentityError } from "../../cursor/identity";
import { todayLagos } from "@/lib/format";
import { loadGarage } from "@/lib/garage";
import type { Garage } from "@/lib/models";
import { readSession } from "@/lib/session";
import type { PersonAccess } from "@/lib/billing";

export type GarageRead =
  | { garage: Garage; access: PersonAccess }
  | { signedOut: true }
  | { automated: true }
  | { needsPlan: PersonAccess };

export async function readGarage(): Promise<GarageRead> {
  await io();
  try {
    const session = await readSession();
    if (session.state === "signed-out") return { signedOut: true };
    if (session.state === "automated") return { automated: true };
    if (!session.access.superAdmin && !session.access.active) return { needsPlan: session.access };
    const garage = await loadGarage(session.access.owner, todayLagos(), session.access.preview);
    return { garage, access: session.access };
  } catch (error) {
    if (error instanceof IdentityError) return { signedOut: true };
    throw error;
  }
}
