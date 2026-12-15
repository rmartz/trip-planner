// Relative, not "@/": next.config.ts loads this file, and its loader only resolves
// the alias in the config file itself.
import { isEmulatorMode } from "../firebase/emulator";

/** The isolated Firebase project behind Vercel previews; the only hosted project with test users. */
export const STAGING_PROJECT_ID = "trip-planner-staging";

/**
 * Whether this server may mint sign-in tokens for test users. Fails closed: it
 * takes a positively identified Vercel preview on the staging Firebase project,
 * or emulator mode. Anything missing or unexpected means no.
 */
export function isImpersonationAllowed(): boolean {
  return (
    isEmulatorMode() ||
    (process.env["VERCEL_ENV"] === "preview" &&
      process.env["FIREBASE_PROJECT_ID"] === STAGING_PROJECT_ID)
  );
}

/**
 * Whether this build should contain the "Viewing as…" menu. Evaluated once by
 * next.config.ts, which inlines the answer as `DEBUG_USER_MENU`: an unset
 * `NEXT_PUBLIC_*` variable is not inlined, so testing the flag directly in a
 * component would leave the menu in the production bundle.
 */
export function isDebugUserMenuInBuild(): boolean {
  return (
    isEmulatorMode() ||
    (process.env["NEXT_PUBLIC_ENABLE_DEBUG_AUTH"] === "true" &&
      process.env["NEXT_PUBLIC_FIREBASE_PROJECT_ID"] === STAGING_PROJECT_ID)
  );
}
