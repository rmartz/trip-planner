---
type: Script
title: seed-emulators
description: Wipes the local Firebase emulators and reseeds them with a sample group trip and sign-in accounts. Emulator-only by construction.
resource: scripts/seed-emulators.ts
tags: [firebase, emulators, seed, local-development]
timestamp: 2026-12-07
---

# seed-emulators.ts

Run as `pnpm emulators:seed` (through `tsx`, so it can import the app's
TypeScript converters) while `pnpm emulators` is running. See
[Local Firebase Emulators](../systems/local-emulators.md) for the full workflow
and what the seed contains.

Each run:

1. Clears every Firestore document, every Auth account and the Realtime
   Database root through the emulators' REST endpoints, and fails with a hint
   if any emulator isn't running.
2. Creates the seeded accounts, the shared
   [test users](../systems/debug-auth.md), in the Auth emulator with the password
   `password`.
3. Writes the documents built by `buildSeed()` in `src/server/dev-seed/`.
4. Writes the seeded unread counts to Realtime Database.

## Safety

The script cannot reach a real Firebase project. Before initializing, it sets
the Admin SDK's emulator host variables (`FIRESTORE_EMULATOR_HOST`,
`FIREBASE_AUTH_EMULATOR_HOST`, `FIREBASE_DATABASE_EMULATOR_HOST`), overwriting
any values in the shell, and it initializes against the offline
`demo-trip-planner` project with no credential.
