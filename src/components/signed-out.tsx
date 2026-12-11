export function SignedOut() {
  return (
    <section className="py-6">
      <h1 className="font-heading text-3xl tracking-tight md:text-5xl">Sign in to open the garage</h1>
      <p className="mt-3 text-base leading-relaxed text-muted-foreground">
        Bay Ledger keeps each garage on the Cursor account that is signed in. Open this page
        while you are signed in, then add a car, the work done on it, and the licences that expire.
      </p>
    </section>
  );
}
