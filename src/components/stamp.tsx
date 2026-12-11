import { cn } from "@/lib/utils";
import type { Tone } from "@/lib/status";

const toneClass: Record<Tone, string> = {
  overdue: "text-destructive",
  soon: "text-soon",
  current: "text-ok",
  undated: "text-muted-foreground",
};

export function Stamp({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className={cn("stamp", toneClass[tone])}>{children}</span>;
}
