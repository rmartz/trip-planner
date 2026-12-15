import { buildPlanDocs } from "./sample-plans";
import {
  addDays,
  buildTripDocs,
  localMidnightAfter,
  type SeedDoc,
} from "./sample-trip";
import { SEED_USER_LIST, type SeedUser } from "./seed-users";

export { SEED_PASSWORD, SEED_USER_LIST, SEED_USERS } from "./seed-users";
export type { SeedUser } from "./seed-users";
export { SEED_STOP_ID, SEED_TRIP_ID } from "./sample-trip";
export type { SeedDoc } from "./sample-trip";

export interface SeedData {
  users: readonly SeedUser[];
  /** Firestore documents, keyed by full path. */
  docs: SeedDoc[];
  /** Realtime Database unread notification counts, keyed by uid. */
  unreadCounts: Record<string, number>;
}

/** Days from the seed run to the trip's first day, so the trip is always upcoming. */
const TRIP_LEAD_DAYS = 30;

function userProfileDocs(
  now: Date,
  unreadCounts: Record<string, number>,
): SeedDoc[] {
  // userProfileToFirebase builds a client-SDK Timestamp, which the Admin SDK
  // refuses to serialize; a Date stores as the same Firestore Timestamp. The
  // unreadCount mirror matches what src/services/notifications.ts maintains.
  return SEED_USER_LIST.map((user) => ({
    path: `users/${user.uid}`,
    data: {
      displayName: user.displayName,
      email: user.email,
      createdAt: addDays(now, -30),
      unreadCount: unreadCounts[user.uid] ?? 0,
    },
  }));
}

function countUnread(docs: SeedDoc[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { path, data } of docs) {
    if (!path.includes("/notifications/") || data["read"] !== false) continue;
    const uid = data["uid"] as string;
    counts[uid] = (counts[uid] ?? 0) + 1;
  }
  return counts;
}

/** The sample seed for the emulators and staging: a single-destination group trip with five members. */
export function buildSeed(now: Date): SeedData {
  const tripStart = localMidnightAfter(now, TRIP_LEAD_DAYS);
  const planDocs = buildPlanDocs(now, tripStart);
  const unreadCounts = countUnread(planDocs);
  return {
    users: SEED_USER_LIST,
    docs: [
      ...userProfileDocs(now, unreadCounts),
      ...buildTripDocs(now, tripStart),
      ...planDocs,
    ],
    unreadCounts,
  };
}
