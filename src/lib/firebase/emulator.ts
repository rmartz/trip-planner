/**
 * Local Firebase Emulator Suite support (see docs/systems/local-emulators.md).
 *
 * Emulator mode is opt-in via `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true` and is
 * honored only outside production builds: `next build` / `next start` set
 * `NODE_ENV=production`, so the flag is inert there and production/staging keep
 * talking to real Firebase. Ports must match `firebase.json`.
 */

/** Offline-only project id; the `demo-` prefix keeps the emulators from ever reaching real Firebase resources. */
export const EMULATOR_PROJECT_ID = "demo-trip-planner";

export const EMULATOR_HOST = "127.0.0.1";

export const EMULATOR_PORTS = {
  auth: 9099,
  database: 9000,
  firestore: 8080,
} as const;

/** Uses the emulator's default namespace, matching a real project's default database. */
export const EMULATOR_DATABASE_URL = `http://${EMULATOR_HOST}:${String(EMULATOR_PORTS.database)}?ns=${EMULATOR_PROJECT_ID}-default-rtdb`;

export function isEmulatorMode(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env["NEXT_PUBLIC_USE_FIREBASE_EMULATORS"] === "true"
  );
}

/**
 * The host env vars the Admin SDK reads to route Auth, Firestore and Realtime
 * Database calls to the emulators.
 */
export const ADMIN_EMULATOR_ENV = {
  FIREBASE_AUTH_EMULATOR_HOST: `${EMULATOR_HOST}:${String(EMULATOR_PORTS.auth)}`,
  FIREBASE_DATABASE_EMULATOR_HOST: `${EMULATOR_HOST}:${String(EMULATOR_PORTS.database)}`,
  FIRESTORE_EMULATOR_HOST: `${EMULATOR_HOST}:${String(EMULATOR_PORTS.firestore)}`,
} as const;

/** Points the Admin SDK at the emulators, keeping any host a developer set explicitly. */
export function applyAdminEmulatorEnv(): void {
  for (const [key, value] of Object.entries(ADMIN_EMULATOR_ENV)) {
    process.env[key] ??= value;
  }
}
