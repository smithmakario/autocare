import "server-only";

import { Onboarding } from "@/components/onboarding";
import { readSession } from "@/lib/session";

export async function OobxFrame() {
  const session = await readSession();
  if (session.state !== "person" || !session.access.oobx) return null;
  return (
    <Onboarding
      name={session.access.name || "There"}
      canWrite={session.access.superAdmin || session.access.active}
    />
  );
}
