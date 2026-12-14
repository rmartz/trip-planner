// Resets the sample trip and the test users in the staging Firebase project, so
// PR previews have the same cast and trip as the local emulators (see
// docs/scripts/seed-staging.md).
//
//   FIREBASE_PROJECT_ID=trip-planner-staging pnpm staging:seed --dry-run
//   FIREBASE_PROJECT_ID=trip-planner-staging pnpm staging:seed
//
// Only deletes and writes the fixtures listed in STAGING_OWNED_ROOTS. Skips
// Realtime Database, which staging doesn't have.

import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { STAGING_PROJECT_ID } from "@/lib/debug-auth/gate";
import { buildSeed, SEED_TRIP_ID } from "@/server/dev-seed";
import {
  assertOwnedDocs,
  assertStagingProject,
  STAGING_OWNED_ROOTS,
} from "@/server/dev-seed/staging";
import { writeSeedDocs } from "./lib/write-seed-docs";

function getCredential() {
  const clientEmail = process.env["FIREBASE_CLIENT_EMAIL"];
  const privateKey = process.env["FIREBASE_PRIVATE_KEY"]?.replace(/\\n/g, "\n");
  return clientEmail && privateKey
    ? cert({ projectId: STAGING_PROJECT_ID, clientEmail, privateKey })
    : applicationDefault();
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const unknownArgs = args.filter((arg) => arg !== "--dry-run");
  if (unknownArgs.length > 0) {
    // A mistyped --dry-run must not turn into a real run.
    throw new Error(`Unknown argument: ${unknownArgs.join(" ")}`);
  }
  assertStagingProject(process.env["FIREBASE_PROJECT_ID"]);

  // The app stores trip days at the server's local midnight, and Vercel's
  // servers run in UTC.
  process.env["TZ"] = "UTC";
  const { docs } = buildSeed(new Date());
  assertOwnedDocs(docs);

  // The Admin SDK honors this variable, so say so rather than claim staging was reset.
  const emulatorHost = process.env["FIRESTORE_EMULATOR_HOST"];
  console.log(
    `Project: ${STAGING_PROJECT_ID}${emulatorHost ? ` on the EMULATOR at ${emulatorHost}, not staging` : ""}`,
  );
  console.log("Deletes, with everything beneath:");
  for (const root of STAGING_OWNED_ROOTS) console.log(`  ${root}`);
  console.log(`Writes ${String(docs.length)} documents:`);
  for (const { path } of docs) console.log(`  ${path}`);

  if (args.includes("--dry-run")) {
    console.log("Dry run: nothing was read, deleted or written.");
    return;
  }

  const db = getFirestore(
    initializeApp({
      credential: getCredential(),
      projectId: STAGING_PROJECT_ID,
    }),
  );
  for (const root of STAGING_OWNED_ROOTS) {
    await db.recursiveDelete(db.doc(root));
  }
  await writeSeedDocs(db, docs);
  console.log(`Done. Trip: /trips/${SEED_TRIP_ID}`);
}

main().catch((error: unknown) => {
  console.error("Staging seed failed:", error);
  process.exit(1);
});
