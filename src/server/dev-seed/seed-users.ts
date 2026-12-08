import { TripRole } from "@/lib/types/trip";

/**
 * Accounts created in the Auth emulator by `pnpm emulators:seed`. Every seeded
 * account signs in through the normal email/password form with
 * {@link SEED_PASSWORD}. Emulator-only: these never exist in a real project.
 */
export interface SeedUser {
  uid: string;
  displayName: string;
  email: string;
  role: TripRole;
}

export const SEED_PASSWORD = "password";

export const SEED_USERS = {
  alex: {
    uid: "seed-alex",
    displayName: "Alex Rivera",
    email: "alex@trip-planner.test",
    role: TripRole.Planner,
  },
  jordan: {
    uid: "seed-jordan",
    displayName: "Jordan Patel",
    email: "jordan@trip-planner.test",
    role: TripRole.Guest,
  },
  morgan: {
    uid: "seed-morgan",
    displayName: "Morgan Lee",
    email: "morgan@trip-planner.test",
    role: TripRole.Guest,
  },
  sam: {
    uid: "seed-sam",
    displayName: "Sam Chen",
    email: "sam@trip-planner.test",
    role: TripRole.Planner,
  },
  taylor: {
    uid: "seed-taylor",
    displayName: "Taylor Brooks",
    email: "taylor@trip-planner.test",
    role: TripRole.Guest,
  },
} as const satisfies Record<string, SeedUser>;

export const SEED_USER_LIST: readonly SeedUser[] = Object.values(SEED_USERS);
