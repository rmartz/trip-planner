import { type FirebaseApp, getApps, initializeApp } from "firebase/app";
import { type Auth, connectAuthEmulator, getAuth } from "firebase/auth";
import {
  connectDatabaseEmulator,
  type Database,
  getDatabase,
} from "firebase/database";
import {
  connectFirestoreEmulator,
  type Firestore,
  getFirestore,
} from "firebase/firestore";
import {
  EMULATOR_DATABASE_URL,
  EMULATOR_HOST,
  EMULATOR_PORTS,
  EMULATOR_PROJECT_ID,
  isEmulatorMode,
} from "./emulator";

const firebaseConfig = {
  apiKey: process.env["NEXT_PUBLIC_FIREBASE_API_KEY"],
  authDomain: process.env["NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"],
  projectId: process.env["NEXT_PUBLIC_FIREBASE_PROJECT_ID"],
  // Only needed for Realtime Database — remove if using Firestore only
  databaseURL: process.env["NEXT_PUBLIC_FIREBASE_DATABASE_URL"],
};

// The emulators need no real project: any API key works and the `demo-`
// project id keeps every call offline.
const emulatorConfig = {
  apiKey: "demo-api-key",
  authDomain: `${EMULATOR_PROJECT_ID}.firebaseapp.com`,
  projectId: EMULATOR_PROJECT_ID,
  databaseURL: EMULATOR_DATABASE_URL,
};

function initializeEmulatorApp(): FirebaseApp {
  const app = initializeApp(emulatorConfig);
  // Each connect must run before the service is first used, so wire all three
  // as soon as the app exists.
  connectAuthEmulator(
    getAuth(app),
    `http://${EMULATOR_HOST}:${String(EMULATOR_PORTS.auth)}`,
    { disableWarnings: true },
  );
  connectFirestoreEmulator(
    getFirestore(app),
    EMULATOR_HOST,
    EMULATOR_PORTS.firestore,
  );
  connectDatabaseEmulator(
    getDatabase(app),
    EMULATOR_HOST,
    EMULATOR_PORTS.database,
  );
  return app;
}

export function getClientApp(): FirebaseApp {
  return (
    getApps().find((a) => a.name === "[DEFAULT]") ??
    (isEmulatorMode() ? initializeEmulatorApp() : initializeApp(firebaseConfig))
  );
}

export function getClientAuth(): Auth {
  return getAuth(getClientApp());
}

export function getClientFirestore(): Firestore {
  return getFirestore(getClientApp());
}

/**
 * Undefined when no Realtime Database is configured. `getDatabase` throws on an
 * empty URL, which is how `deployment/*.yml` spells "not set up".
 */
export function getClientDatabase(): Database | undefined {
  return isEmulatorMode() || firebaseConfig.databaseURL
    ? getDatabase(getClientApp())
    : undefined;
}
