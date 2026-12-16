---
type: System
title: Debug Auth (Test Users)
description: The "Viewing as…" menu that signs in as any test user in one click on PR previews and against the local emulators, how it works, and what keeps it out of production.
resource: src/app/api/debug/impersonate/route.ts
tags: [auth, firebase, debug, staging, preview, emulators, security]
timestamp: 2026-12-15
---

# Debug Auth (Test Users)

Planners and guests see and do different things, so testing means being several
people. On PR previews (opt-in: only PRs labelled `preview` deploy one) and
against the [local emulators](local-emulators.md), every page has a **Viewing
as…** menu in the bottom-right corner. It shows who is signed in, and picking
another test user signs in as them and reloads the page.
It works signed out too: on the sign-in page it continues to the page you were
after.

The one screen without the menu is the app-wide crash page, which replaces the
whole layout. Open `/` to switch from there.

The cast is the same everywhere:

| Test user     | Role on the sample trip |
| ------------- | ----------------------- |
| Alex Rivera   | Planner                 |
| Sam Chen      | Planner                 |
| Jordan Patel  | Guest                   |
| Morgan Lee    | Guest                   |
| Taylor Brooks | Guest                   |

Everyone is on **Seattle Group Trip** (`/trips/seed-seattle-trip`). Locally it
comes from [`pnpm emulators:seed`](../scripts/seed-emulators.md), and on staging
from [`pnpm staging:seed`](../scripts/seed-staging.md), which someone has to have
run once; until then a preview signs in but has no trip.

## Two users side by side

A sign-in belongs to a host name, so the tabs on one host share one user. To keep
two signed in at once:

- **Locally,** use a different `*.localhost` name for each. They all reach the same
  dev server with nothing to set up: open `http://alex.localhost:3000` and
  `http://jordan.localhost:3000`, and pick the matching user in each. Chrome and
  Firefox resolve these names by themselves.
  A name you haven't used yet starts signed out, which is the quickest way to test
  that state.
- **On a preview,** open the second user in a private window or another browser
  profile. Each preview URL also has its own sign-in.

Give each dev server its own host name too. Two servers on different `localhost`
ports share the session cookie, which the server goes by, but not the Firebase
sign-in, which the menu shows. Switching on one port leaves the other saying
"Viewing as Alex" while the session belongs to Jordan. Another browser context on
the same host (a second browser pane, a test runner) can do the same.

The menu corrects this itself. `useSessionSync` asks `GET /api/auth/session`
whose session it is when auth resolves, on every route change, and whenever the
window regains focus or the tab is shown. If the session belongs to another test
user, the tab follows it: it signs its own client in as that user and reloads.
Following never writes the session, so the last user picked anywhere on the host
wins, as it already does between tabs of one browser. That includes signing
out: once the session has ended, the tab signs its client out too, so a sign-out
anywhere on the host sticks. A uid that isn't a test user can't be followed, so
the tab signs its client out and leaves that session alone; a tab that is
already signed out stays as it is. The menu then shows no one while the API
still answers as that session's user, until a test user is picked or that
session signs out. A session that couldn't be checked
(`GET /api/auth/session` answers 503) changes nothing. The check skips the sign-in, sign-up and password-reset pages, whose flows create
the session themselves, and waits for a switch or sign-in still in progress. The
menu ignores a pick while a switch is under way, and a follow that fails
reloads the tab. A `session-sync-reloaded` flag in `sessionStorage` lets it
switch only once in a row. The check lives in the menu, so builds without the
menu don't run it.

Going back and forth between two contexts on one host therefore switches the
tab you return to over to whoever was picked last. Separate host names remain
the way to keep two users side by side.

## How a switch works

It is a real sign-in, so Firestore rules and API permissions apply exactly as
they do for a real account:

1. `POST /api/debug/impersonate` returns
   `createCustomToken(uid, { synthetic: true })`. Custom tokens don't need the
   domain to be on Firebase's authorized-domains list, which is what blocks OAuth
   on the per-deployment preview URLs.
2. The client signs in with the token and creates the session cookie, as the
   OAuth buttons do.
3. The page reloads in full, which drops the previous user's React Query cache,
   router cache and component state. Other tabs on the same host reload too, and
   so does a page the browser restores from its back/forward cache.

The endpoint signs people in, so `src/proxy.ts` leaves it out of the matcher;
otherwise a signed-out call would be redirected to `/sign-in`.

## Components

- **Cast** — [`src/lib/debug-auth/test-profiles.ts`](../../src/lib/debug-auth/test-profiles.ts),
  the single source for the endpoint's allowlist, the menu and both seeds.
- **Gates** — [`src/lib/debug-auth/gate.ts`](../../src/lib/debug-auth/gate.ts).
- **Endpoint** — `src/app/api/debug/impersonate/route.ts`.
- **Menu** — `src/features/debug-auth/`, mounted once in `src/app/layout.tsx`.
- **Session sync** — `src/features/debug-auth/use-session-sync.ts`, run by the
  menu, with the session check in
  [`src/lib/auth/session-cookie.ts`](../../src/lib/auth/session-cookie.ts).

## Defense in depth

The endpoint mints sign-ins for whoever asks, so several independent layers bound
it:

1. **Environment gate, fails closed.** `isImpersonationAllowed()` takes either
   `VERCEL_ENV=preview` together with `FIREBASE_PROJECT_ID=trip-planner-staging`,
   or [emulator mode](local-emulators.md#emulator-mode-and-its-production-gate).
   Anything else, including a missing value, is a 404.
2. **Reserved uid namespace.** Only uids with the `synthetic:` prefix. Real
   Firebase uids are 28-character random strings with no colon, so no real user's
   uid can match.
3. **Allowlist.** The uid must also belong to the cast.
4. **Token claim.** Tokens carry `{ synthetic: true }`, so these sessions can be
   told apart from real ones.
5. **Not in the production bundle.** `next.config.ts` inlines
   `isDebugUserMenuInBuild()` as `DEBUG_USER_MENU`, and other builds drop the
   menu as dead code. It needs emulator mode, or `NEXT_PUBLIC_ENABLE_DEBUG_AUTH`
   (set only in `deployment/preview.yml`) on the staging project. Testing the
   flag directly in a component is not enough: Next.js doesn't inline an unset
   `NEXT_PUBLIC_*` variable, so the code stays in the bundle.

To check the last layer, build with production's public values and look for the
menu in the client files. The second command should print nothing:

```bash
NEXT_PUBLIC_FIREBASE_PROJECT_ID=trip-planner-ae59d pnpm build
grep -rl "Viewing as" .next/static
```

If every layer but the namespace and allowlist failed, the result would still
be a test user with no access to real users' data.
