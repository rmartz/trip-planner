---
type: System
title: Local Firebase Emulators
description: How the app runs fully locally against the Firebase Emulator Suite (Auth, Firestore, Realtime Database), how emulator mode is gated out of production, and the seeded sample trip.
resource: src/lib/firebase/emulator.ts
tags: [firebase, emulators, local-development, seed, auth]
timestamp: 2026-12-15
---

# Local Firebase Emulators

The app can run with no Firebase credentials and no hosted environment. The
[Firebase Emulator Suite](https://firebase.google.com/docs/emulator-suite) stands
in for Auth, Firestore and Realtime Database, and a seed script fills it with a
realistic group trip to click through.

## Quick start

Requires Java 21+ (the Firestore and Realtime Database emulators are JVM
programs). The `firebase` CLI is a pinned devDependency, so there is nothing
else to install.

```bash
echo "NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true" >> .env.local
pnpm emulators        # terminal 1: Auth, Firestore, RTDB + UI on :4000
pnpm emulators:seed   # terminal 2: wipe and reseed the emulators
pnpm dev              # terminal 2: the app on :3000
```

Pick a user from the **Viewing as…** menu in the bottom-right corner of any page,
or sign in at `/sign-in` with a seeded email and the password `password`:

| Email                      | Name          | Role    |
| -------------------------- | ------------- | ------- |
| `alex@trip-planner.test`   | Alex Rivera   | Planner |
| `sam@trip-planner.test`    | Sam Chen      | Planner |
| `jordan@trip-planner.test` | Jordan Patel  | Guest   |
| `morgan@trip-planner.test` | Morgan Lee    | Guest   |
| `taylor@trip-planner.test` | Taylor Brooks | Guest   |

The trip is at `/trips/seed-seattle-trip`; its one stop is `seed-stop-seattle`. Inspect or edit data in the
Emulator UI at <http://127.0.0.1:4000>. Emulator data is in memory, so restarting
`pnpm emulators` clears it; rerun `pnpm emulators:seed` afterwards.

- **Java installed but not found.** Homebrew's `openjdk@21` isn't on the `PATH`
  by default. Prefix the command:
  `PATH="/opt/homebrew/opt/openjdk@21/bin:$PATH" pnpm emulators`.
- **Sign out before reseeding.** The seed recreates the accounts, so an open
  session stops working. Sign in again afterwards.
- **Running a second set of emulators** (two worktrees at once). Copy
  `firebase.json` to an untracked file with free ports (give `hub`, `logging`
  and Firestore's `websocketPort` their own ports too), change `EMULATOR_PORTS`
  to match, and pass the file with `--config`. Don't commit either change.
  Browse each app on its own `<name>.localhost` host, because cookies are shared
  between ports of the same host.

## Configuration

- [`firebase.json`](../../firebase.json) configures the Auth (9099), Firestore
  (8080) and Realtime Database (9000) emulators and the UI (4000). Firestore
  loads `firestore.rules` and `firestore.indexes.json`; Realtime Database loads
  `database.rules.json`, which lets a signed-in user read only their own
  `users/{uid}/unreadCount`. It is written for the emulator to mirror the
  intended production access; the real project's Realtime Database rules are
  not deployed from this repo, so don't run `firebase deploy` against a real
  project from here. All writes go through the Admin SDK, as in
  production.
- `pnpm emulators` runs against the project id `demo-trip-planner`. The `demo-`
  prefix makes it an offline-only project: the emulators never contact a real
  Firebase project, and no login is needed.
- The ports live in both `firebase.json` and
  [`src/lib/firebase/emulator.ts`](../../src/lib/firebase/emulator.ts); keep
  them in step.

## Emulator mode and its production gate

`isEmulatorMode()` is true only when **both** hold:

1. `NEXT_PUBLIC_USE_FIREBASE_EMULATORS` is exactly `"true"`, and
2. `NODE_ENV` is not `"production"`.

`next build` and `next start` always run with `NODE_ENV=production`, so the flag
has no effect in a production build. Next.js inlines both values into the
client bundle, so the emulator branch is removed from production client code
entirely. Production and staging keep their existing config paths unchanged.

When emulator mode is on:

- **Client SDK** (`src/lib/firebase/client.ts`) initializes with placeholder
  config for the `demo-trip-planner` project and calls `connectAuthEmulator`,
  `connectFirestoreEmulator` and `connectDatabaseEmulator` before any service
  is used. No `NEXT_PUBLIC_FIREBASE_*` values are needed.
- **Admin SDK** (`src/lib/firebase/admin.ts`) initializes without a service
  account and sets `FIREBASE_AUTH_EMULATOR_HOST`, `FIRESTORE_EMULATOR_HOST` and
  `FIREBASE_DATABASE_EMULATOR_HOST`, which the Admin SDK reads to route every
  call to the emulators. A host already set in the environment is kept.

Session cookies, `verifySessionUid` in `src/lib/auth/session-cookie.ts` (used by
the proxy and `/api/auth/session`) and the API routes'
Admin calls all work against the Auth emulator unchanged.

## Seed data

[`pnpm emulators:seed`](../scripts/seed-emulators.md) builds its documents in
[`src/server/dev-seed/`](../../src/server/dev-seed/index.ts) through the domain
converters (`tripToFirebase()`, `stopToFirebase()`, `lodgingToFirebase()`,
`activityToFirebase()`, `expenseToFirebase()` and the rest), so seeded documents
match what the app writes. MVP trips are single-destination, so the trip
**Seattle Group Trip** has exactly one stop and no legs. It starts 30 days after
the seed runs, so it is always upcoming, and lasts five nights. It has:

- five account members (two planners, three guests) and one non-account member,
  Riley, proxied by Jordan. Taylor arrives a day late, and Morgan and Riley
  leave early (see [member stays](single-destination-trips.md#member-stays));
- one stop, Seattle, with its lodging records, including a host with spare
  capacity who invited two guests, a guest who still needs a place (Jordan,
  invited) and another who hasn't been invited (Morgan);
- transport for both directions (see [transport](transport.md)): getting
  there, Sam drives with seats, Taylor rides along and Jordan has a seat
  offer; heading home, Jordan still needs a ride, so the stored transport gap
  is 1;
- five proposed activities, one of them pinned, each with a proposer, and
  their [activity poll](trip-polls.md) with votes from four members (Sam has
  not voted);
- four expenses using even and custom splits, one linked to the stop;
- availability for three members, a catalog destination attached to the stop,
  two unread notifications for Jordan (with the matching unread count in
  Realtime Database) and a read one for Morgan.

`memberUids` is identical on the trip, member and stop documents, per the
[memberUids fan-out invariant](member-uids-fan-out.md). `src/server/dev-seed`
specs assert this, along with the single stop, the absence of legs, and that
the trip's stored `transportGapCount` matches the seeded transport entries.

## Testing alongside another worktree

Each running copy needs its own emulators, port and host:

- **Emulators:** the ports are hard-coded. Copy `firebase.json` and the three
  rules and index files it names to a scratch directory, change every port there
  (and add `hub`, `logging` and Firestore `websocketPort`, which otherwise use
  shared defaults), then make the matching edit to `EMULATOR_PORTS` in
  `src/lib/firebase/emulator.ts`. Start them with
  `pnpm exec firebase emulators:start --project demo-trip-planner --config <scratch>/firebase.json`.
  Never commit the edit.
- **Host:** cookies are shared across `localhost` ports, so signing in to one
  copy signs you out of another. Browse at `http://<name>.localhost:<port>`;
  Next.js allows any `*.localhost` host in development without configuration.
- **Switching users:** use the **Viewing as…** menu; see
  [Switching users](#switching-users).
- **Trip dates:** hosted servers run in UTC. To check dates as a browser west of
  UTC sees them, run both the seed and the server in UTC (`TZ=UTC pnpm emulators:seed`,
  `TZ=UTC pnpm dev`) and use a browser in a US timezone. With both on the same
  local timezone, an off-by-one-day bug stays hidden.
- **Notifications:** the bell is in the home page header (`/notifications`),
  not on trip pages. A notification names the stop but not the trip, so on a
  copy of the sample trip, check which trip a notification opens before acting
  there.

## Switching users

The **Viewing as…** menu on every page signs in as any seeded account in one
click, with the same endpoint and cast as PR previews. [Debug auth](debug-auth.md)
covers how it works and how to keep
[two users signed in side by side](debug-auth.md#two-users-side-by-side). The
email/password form keeps working for testing sign-in itself.
