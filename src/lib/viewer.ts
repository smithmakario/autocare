import "server-only";

import { headers } from "next/headers";
import { requireIdentity, type VerifiedIdentity } from "../../cursor/identity";

export async function viewer(): Promise<VerifiedIdentity> {
  return requireIdentity(await headers(), { onFailure: "throw" });
}

/**
 * Preview and the published app share one database. The stage is part of the
 * key so a preview session cannot read or change the published garage.
 */
export function ownerKey(identity: VerifiedIdentity): string {
  return `${identity.stage}:${identity.sub}`;
}
