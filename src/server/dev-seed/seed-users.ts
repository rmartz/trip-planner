import {
  TEST_CAST,
  TEST_PROFILES,
  type TestProfile,
} from "@/lib/debug-auth/test-profiles";

/** A member of the seeded trip. The cast itself lives in `src/lib/debug-auth`. */
export type SeedUser = TestProfile;

/**
 * Password of every account `pnpm emulators:seed` creates in the Auth emulator,
 * for the normal email/password form. Emulator-only: the staging seed creates
 * no Auth accounts, so this never works against a real project.
 */
export const SEED_PASSWORD = "password";

export const SEED_USERS = TEST_CAST;

export const SEED_USER_LIST: readonly SeedUser[] = TEST_PROFILES;
