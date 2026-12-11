"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="max-w-lg py-10">
      <h1 className="font-heading text-4xl tracking-tight">The log did not load</h1>
      <p className="mt-3 text-muted-foreground">
        The garage could not be read just now. Try again, and if it keeps failing the record is
        still stored.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
      >
        Try again
      </button>
    </section>
  );
}
