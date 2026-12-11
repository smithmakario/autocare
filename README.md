# Bay Ledger

A garage log sold as a yearly subscription. Each signed-in person keeps their own cars: servicing, repairs, parts and the amount paid, plus licences with a renewal date and the day they expire. The plan is ₦1,000 a year. A super admin sees every member, records a payment, adds a year, revokes access, and can grant another super admin.

A vehicle owner keeps their own cars and can visit more than one garage. Open a garage and choose which car to fix there. The first sign-in walks through that. Settings has an out-of-box switch: on runs the introduction again, off leaves it closed. Settings also deletes the profile, which clears that account’s cars, garages, licences, and subscription.

On a published copy the super admin is the Cursor account `sisanmi.smith@makarioworks.com`. Extra addresses can be listed in `SUPER_ADMIN_EMAILS`, separated by commas. On a local dev server the simulated viewer is also a super admin, so the studio page is available at `/admin` without a second account. A local subscription does not carry over to the published app.

Amounts are in Nigerian naira. Odometer readings are in kilometres. “Due soon” uses today’s date in Lagos: within 30 days, or within 1,000 km of the next service.

## Run it locally

```bash
npm install
npm run dev
```

The dev server listens on port 3847. Local data is stored in `.pglite/` (gitignored). The first time the garage is empty, two example cars are loaded so the log is visible. Remove them from the garage when you want only your own cars. Open `/account` for the plan and `/admin` for the studio.

On a published copy, each signed-in person has their own garage. A preview copy keeps its records separate from the published one.
