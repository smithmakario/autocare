export function Fallback({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col gap-4 py-2">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="h-24 animate-pulse rounded-2xl bg-muted" />
      <div className="h-36 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}
