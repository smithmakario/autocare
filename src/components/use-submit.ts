"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ActionResult } from "@/lib/actions";

export function useSubmit(action: (formData: FormData) => Promise<ActionResult>) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(formData: FormData, onDone?: () => void) {
    setPending(true);
    setError(null);
    try {
      const result = await action(formData);
      setPending(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onDone?.();
      if (result.redirectTo) router.push(result.redirectTo);
    } catch {
      setPending(false);
      setError("Something went wrong. Try again.");
    }
  }

  return { pending, error, setError, submit };
}
