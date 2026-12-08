// Seeds the local Firebase Emulator Suite with a sample group trip and the
// accounts to sign in as (see docs/systems/local-emulators.md). Run with
// `pnpm emulators:seed` while `pnpm emulators` is running.
//
// Emulator-only by construction: it forces the Admin SDK's emulator host env
// vars and the offline `demo-` project before initializing, so it cannot reach a
// real Firebase project. Each run wipes the emulators and reseeds from scratch.

import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getDatabase } from "firebase-admin/database";
import { getFirestore } from "firebase-admin/firestore";
import {
  ADMIN_EMULATOR_ENV,
  EMULATOR_DATABASE_URL,
  EMULATOR_PROJECT_ID,
} from "@/lib/firebase/emulator";
import { getUnreadCountPath } from "@/lib/firebase/schema/unread-count";
import {
  buildSeed,
  SEED_PASSWORD,
  SEED_STOP_ID,
  SEED_TRIP_ID,
} from "@/server/dev-seed";

// Explicit assignment (not ??=) so a stray real host in the shell can't redirect the seed.
Object.assign(process.env, ADMIN_EMULATOR_ENV);

const MAX_BATCH_WRITES = 499;

async function resetEmulators(): Promise<void> {
  const firestore = `http://${ADMIN_EMULATOR_ENV.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${EMULATOR_PROJECT_ID}/databases/(default)/documents`;
  const auth = `http://${ADMIN_EMULATOR_ENV.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${EMULATOR_PROJECT_ID}/accounts`;
  // Deleting the database root also proves the RTDB emulator is up; the Admin
  // SDK would otherwise retry forever against a missing emulator.
  const database = EMULATOR_DATABASE_URL.replace("?", "/.json?");
  for (const url of [firestore, auth, database]) {
    let response: Response;
    try {
      response = await fetch(url, {
        method: "DELETE",
        // The RTDB emulator treats the "owner" token as an admin.
        headers: { Authorization: "Bearer owner" },
      });
    } catch {
      throw new Error(
        `Could not reach the emulators at ${url}. Start them with \`pnpm emulators\` first.`,
      );
    }
    if (!response.ok) {
      throw new Error(
        `Emulator reset failed (${String(response.status)}): ${url}`,
      );
    }
  }
}

async function main(): Promise<void> {
  await resetEmulators();

  const app = initializeApp({
    projectId: EMULATOR_PROJECT_ID,
    databaseURL: EMULATOR_DATABASE_URL,
  });
  const auth = getAuth(app);
  const db = getFirestore(app);
  // Converters such as nonAccountMemberToFirebase emit explicit `undefined`s.
  db.settings({ ignoreUndefinedProperties: true });
  const rtdb = getDatabase(app);

  const seed = buildSeed(new Date());

  await Promise.all(
    seed.users.map((user) =>
      auth.createUser({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        password: SEED_PASSWORD,
        emailVerified: true,
      }),
    ),
  );

  for (let i = 0; i < seed.docs.length; i += MAX_BATCH_WRITES) {
    const batch = db.batch();
    for (const { path, data } of seed.docs.slice(i, i + MAX_BATCH_WRITES)) {
      batch.set(db.doc(path), data);
    }
    await batch.commit();
  }

  await Promise.all(
    Object.entries(seed.unreadCounts).map(([uid, count]) =>
      rtdb.ref(getUnreadCountPath(uid)).set(count),
    ),
  );

  console.log(
    `Seeded ${String(seed.docs.length)} documents and trip ${SEED_TRIP_ID}.`,
  );
  console.log(
    `Sign in at http://localhost:3000/sign-in with password "${SEED_PASSWORD}":`,
  );
  for (const user of seed.users) {
    console.log(
      `  ${user.email.padEnd(28)} ${user.displayName} (${user.role})`,
    );
  }
  console.log(
    `Trip: http://localhost:3000/trips/${SEED_TRIP_ID} (stop ${SEED_STOP_ID})`,
  );

  // The Realtime Database client keeps the process alive; close it explicitly.
  rtdb.goOffline();
}

main().catch((error: unknown) => {
  console.error("Emulator seeding failed:", error);
  process.exit(1);
});
