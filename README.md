# Bay Ledger

A garage log for the cars you keep. Record servicing, repairs, and parts runs — each part that was changed and the amount paid — and keep licences next to that, with a renewal due date and the day they expire.

Amounts are in Nigerian naira. Odometer readings are in kilometres. “Due soon” uses today’s date in Lagos: within 30 days, or within 1,000 km of the next service.

## Run it locally

```bash
npm install
npm run dev
```

The dev server listens on port 3847. Local data is stored in `.pglite/` (gitignored). The first time the garage is empty, two example cars are loaded so the log is visible. Remove them from the garage when you want only your own cars.

On a published copy, each signed-in person has their own garage. A preview copy keeps its records separate from the published one.
