# Systems

Cross-cutting subsystems that span several files. Return here from the
[documentation index](../index.md).

- [Deployment Config Pipeline](deployment-config.md) — how public config in
  `deployment/{env}.yml` is structured and validated against the schema.
- [Debug Auth (Test Users)](debug-auth.md) — the "Viewing as…" menu that signs in
  as any test user on previews and locally, side-by-side use, and its
  defense-in-depth safety layers.
- [Storybook CI](storybook-ci.md) — how the gating Storybook test/build checks
  and the advisory per-PR screenshot gallery are delegated to the shared
  `rmartz/storybook-ci` reusable workflows, and the PAT the gallery needs.
- [pr-policy](pr-policy.md) — the shared PR content checks that post the
  `pr-policy` verdict; this repo keeps the UAT gate (a PR waits for
  `no UAT needed` or `UAT passed`).
- [Local Firebase Emulators](local-emulators.md) — running the app fully
  locally against the Auth, Firestore and Realtime Database emulators, the
  production gate on emulator mode, and the seeded sample trip.
- [memberUids Fan-Out Invariant](member-uids-fan-out.md) — how the denormalized
  `memberUids` array is kept in sync across every client-readable trip
  document on membership changes, and why it is a security requirement.
- [Single-Destination Trips and Member Stays](single-destination-trips.md) —
  how each trip gets one stop that the UI resolves automatically, and the
  optional per-member arrival/departure dates behind person-nights.
- [Trip Availability (Removed for the MVP)](trip-availability.md) — why the
  Availability UI was removed and redirected for the MVP, the backend kept for
  the date poll, and why the poll will enter dates differently.
- [Trip Polls and Activity Votes](trip-polls.md) — the trip-scoped
  Yes/Maybe/No poll, one poll per stop backing activity proposals, and how
  votes are cast, tallied and read.
- [Lodging Status, Offers and Gap Count](lodging.md) — how members set their
  own lodging status, how hosts offer spare beds and guests answer, and how
  demand, supply and the trip's lodging gap count are computed.
- [Transport There and Home](transport.md) — trip-level transport keyed by
  direction: members' own status, drivers' seat offers, claiming a seat, and
  the per-direction demand, supply and transport gap count.
- [Retro Map Theme](retro-map-theme.md) — the colour tokens and type-scale
  utilities in `globals.css`, their contrast rules, and why the app renders
  light-only.
