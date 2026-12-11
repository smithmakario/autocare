import "server-only";

import { io } from "next/cache";
import { IdentityError, type PersonIdentity } from "../../cursor/identity";
import { touchPerson, type PersonAccess } from "@/lib/billing";
import { viewer } from "@/lib/viewer";

export type Session =
  | { state: "signed-out" }
  | { state: "automated" }
  | { state: "person"; access: PersonAccess };

export async function readSession(): Promise<Session> {
  await io();
  try {
    const identity = await viewer();
    if (identity.kind === "key") return { state: "automated" };
    const access = await touchPerson(identity as PersonIdentity);
    return { state: "person", access };
  } catch (error) {
    if (error instanceof IdentityError) return { state: "signed-out" };
    throw error;
  }
}

export function sameStage(access: PersonAccess, owner: string): boolean {
  return owner.startsWith(`${access.stage}:`) && owner.length > access.stage.length + 1;
}
