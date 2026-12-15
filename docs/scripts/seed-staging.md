---
type: Script
title: seed-staging
description: Resets the sample trip and the test users in the staging Firebase project, so PR previews have the same cast and data as the local emulators. Refuses every other project.
resource: scripts/seed-staging.ts
tags: [firebase, firestore, auth, debug, staging, seed]
timestamp: 2026-12-13
---

# seed-staging.ts

Writes the sample trip and the five test users to `trip-planner-staging`, the
Firebase project behind PR previews. It builds the same documents as
[seed-emulators](seed-emulators.md) (`buildSeed()` in `src/server/dev-seed/`), so
a preview and a local run show the same people and trip. Run it once to set
staging up, and again to put the trip back to its starting state. The trip always
starts 30 days after the last run.

It replaces `seed-test-profiles.mjs`, which wrote only bare profiles for a
separate cast.

## Usage

```bash
FIREBASE_PROJECT_ID=trip-planner-staging pnpm staging:seed --dry-run
FIREBASE_PROJECT_ID=trip-planner-staging pnpm staging:seed
```

`--dry-run` lists what would be deleted and written. It needs no credentials and
contacts nothing. Any other argument is an error, so a mistyped flag can't start
a real run.

## What it touches

A run deletes these documents and everything beneath them, then writes them
again:

- `trips/seed-seattle-trip`
- `users/{uid}` for each test user

That includes anything testers added there, such as extra expenses on the sample
trip. Nothing else is deleted or overwritten: trips testers created, real
accounts and other users' documents stay. The list is `STAGING_OWNED_ROOTS` in
`src/server/dev-seed/staging.ts`, and the script refuses to write a seed document
outside it.

It doesn't write:

- **Auth accounts.** Firebase creates an account on the first custom-token
  sign-in, without an email, so the app drawer shows none on previews. The
  emulators' password never exists on staging.
- **Realtime Database.** Staging has none, so the unread counts live only on the
  `users/{uid}` documents.

Two things survive a reset. Invite links testers made for the sample trip live in
`invites/{token}` and still admit people to it. `users/synthetic:planner`,
`users/synthetic:guest` and `users/synthetic:driver` from the old script are no
longer used, and can be deleted by hand.

To try a real run without touching staging, set `FIRESTORE_EMULATOR_HOST` to a
local emulator; the first line of output says that the emulator is the target.

## Safety

`FIREBASE_PROJECT_ID` must be exactly `trip-planner-staging`. A missing value or
any other project stops the run before anything is contacted. The Admin SDK is
then initialized with the staging project id as a constant.

## Credentials

Uses `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` from the environment when
both are set, otherwise application-default credentials
(`gcloud auth application-default login`).
