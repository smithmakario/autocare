import Link from "next/link";

export default function NotFound() {
  return (
    <section className="max-w-lg py-10">
      <h1 className="font-heading text-4xl tracking-tight">That car is not in the garage</h1>
      <p className="mt-3 text-muted-foreground">
        It may have been removed, or it belongs to a different garage.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
      >
        Back to the garage
      </Link>
    </section>
  );
}
