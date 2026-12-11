import "server-only";

import { headers } from "next/headers";

export class WriteRefused extends Error {
  constructor() {
    super("Cross-site request refused");
    this.name = "WriteRefused";
  }
}

export function writeAllowed(site: string | null, origin: string | null): boolean {
  if (site !== null && site !== "same-origin" && site !== "none") return false;
  if (site === null && (origin === null || origin === "null")) return false;
  return true;
}

export async function assertWriteAllowed(): Promise<void> {
  const incoming = await headers();
  if (!writeAllowed(incoming.get("sec-fetch-site"), incoming.get("origin"))) {
    throw new WriteRefused();
  }
}
