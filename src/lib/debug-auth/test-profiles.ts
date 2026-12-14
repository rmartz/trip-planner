import { TripRole } from "@/lib/types/trip";

/**
 * A test user that can be signed in as without credentials (see
 * docs/systems/debug-auth.md). `role` is the user's role on the sample trip.
 */
export interface TestProfile {
  uid: string;
  displayName: string;
  email: string;
  role: TripRole;
}

/**
 * The reserved uid prefix that marks a uid as synthetic. Firebase-generated
 * real uids are 28-character random strings that never contain a colon and we
 * never assign custom uids in production, so a real user's uid can never match
 * this prefix.
 */
export const SYNTHETIC_UID_PREFIX = "synthetic:";

/**
 * The one cast of test users, shared by the impersonation allowlist, the
 * "Viewing as…" menu, and the emulator and staging seeds.
 */
export const TEST_CAST = {
  alex: {
    displayName: "Alex Rivera",
    email: "alex@trip-planner.test",
    role: TripRole.Planner,
    uid: `${SYNTHETIC_UID_PREFIX}alex`,
  },
  jordan: {
    displayName: "Jordan Patel",
    email: "jordan@trip-planner.test",
    role: TripRole.Guest,
    uid: `${SYNTHETIC_UID_PREFIX}jordan`,
  },
  morgan: {
    displayName: "Morgan Lee",
    email: "morgan@trip-planner.test",
    role: TripRole.Guest,
    uid: `${SYNTHETIC_UID_PREFIX}morgan`,
  },
  sam: {
    displayName: "Sam Chen",
    email: "sam@trip-planner.test",
    role: TripRole.Planner,
    uid: `${SYNTHETIC_UID_PREFIX}sam`,
  },
  taylor: {
    displayName: "Taylor Brooks",
    email: "taylor@trip-planner.test",
    role: TripRole.Guest,
    uid: `${SYNTHETIC_UID_PREFIX}taylor`,
  },
} as const satisfies Record<string, TestProfile>;

export const TEST_PROFILES: readonly TestProfile[] = Object.values(TEST_CAST);

/** Whether a uid carries the reserved synthetic prefix. */
export function hasSyntheticPrefix(uid: string): boolean {
  return uid.startsWith(SYNTHETIC_UID_PREFIX);
}

/** Whether a uid is both synthetic-prefixed and one of the test users. */
export function isEligibleTestUid(uid: string): boolean {
  return (
    hasSyntheticPrefix(uid) &&
    TEST_PROFILES.some((profile) => profile.uid === uid)
  );
}
