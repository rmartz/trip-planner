import type { DocumentData } from "firebase-admin/firestore";
import { destinationToFirebase } from "@/lib/firebase/schema/destination";
import { nonAccountMemberToFirebase } from "@/lib/firebase/schema/non-account-member";
import {
  stopToFirebase,
  tripMemberToFirebase,
  tripToFirebase,
} from "@/lib/firebase/schema/trip";
import { toDateKey } from "@/lib/dates";
import type { MemberStay } from "@/lib/trips/stay";
import { SEED_USER_LIST, SEED_USERS } from "./seed-users";

/** One Firestore document to write, addressed by its full slash path. */
export interface SeedDoc {
  path: string;
  data: DocumentData;
}

export const SEED_TRIP_ID = "seed-seattle-trip";
/** MVP trips are single-destination: the `stops` subcollection holds exactly one stop. */
export const SEED_STOP_ID = "seed-stop-seattle";
/** Length of the trip in days after its first day. */
export const SEED_TRIP_NIGHTS = 5;
export const SEED_NON_ACCOUNT_MEMBER_ID = "seed-nam-riley";

/** The date `days` calendar days after `start`, at the same local time of day. */
export function addDays(start: Date, days: number): Date {
  const date = new Date(start);
  date.setDate(date.getDate() + days);
  return date;
}

/**
 * Local midnight `days` after `now`. The app stores trip and stop dates at local
 * midnight (see src/app/api/trips/route.ts) and keys days with toDateKey.
 */
export function localMidnightAfter(now: Date, days: number): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
}

export const tripPath = `trips/${SEED_TRIP_ID}`;

/**
 * Members who don't attend the whole trip, as day offsets from the trip's
 * start. Everyone else (and Riley's arrival) defaults to the full range.
 */
function seedStays(tripStart: Date): Record<string, MemberStay> {
  const day = (offset: number) => toDateKey(addDays(tripStart, offset));
  return {
    [SEED_USERS.taylor.uid]: { arrivalDate: day(1) },
    [SEED_USERS.morgan.uid]: { departureDate: day(3) },
    [SEED_NON_ACCOUNT_MEMBER_ID]: { departureDate: day(4) },
  };
}

/** Sorted account-member uids, identical on every client-readable trip doc (member-uids-fan-out). */
export const SEED_MEMBER_UIDS: string[] = SEED_USER_LIST.map(
  (user) => user.uid,
).sort();

/**
 * The trip skeleton: the trip, its members, its single stop, a non-account
 * member and a catalog destination attached to the stop. `tripStart` is the
 * first day of the trip.
 */
export function buildTripDocs(now: Date, tripStart: Date): SeedDoc[] {
  const memberUids = SEED_MEMBER_UIDS;
  const tripEnd = addDays(tripStart, SEED_TRIP_NIGHTS);
  const stays = seedStays(tripStart);

  return [
    {
      path: tripPath,
      data: tripToFirebase({
        name: "Seattle Group Trip",
        startDate: tripStart,
        endDate: tripEnd,
        createdAt: addDays(now, -14),
        createdBy: SEED_USERS.alex.uid,
        memberUids,
        inviteToken: "seed-invite-token",
        // Stored gaps for the seeded lodging and transport (the services keep
        // these current on every write); the seed spec checks they match.
        gapCount: 0,
        transportGapCount: 1,
      }),
    },
    ...SEED_USER_LIST.map((user, index) => ({
      path: `${tripPath}/members/${user.uid}`,
      data: tripMemberToFirebase({
        uid: user.uid,
        role: user.role,
        joinedAt: addDays(now, index - 14),
        memberUids,
        ...stays[user.uid],
      }),
    })),
    {
      path: `${tripPath}/stops/${SEED_STOP_ID}`,
      data: stopToFirebase({
        name: "Seattle",
        startDate: tripStart,
        endDate: tripEnd,
        order: 0,
        memberUids,
      }),
    },
    {
      path: `${tripPath}/nonAccountMembers/${SEED_NON_ACCOUNT_MEMBER_ID}`,
      data: nonAccountMemberToFirebase({
        name: "Riley Patel",
        proxiedBy: SEED_USERS.jordan.uid,
        proxiedByName: SEED_USERS.jordan.displayName,
        claimToken: "seed-claim-riley",
        claimedBy: undefined,
        ...stays[SEED_NON_ACCOUNT_MEMBER_ID],
      }),
    },
    {
      path: `users/${SEED_USERS.alex.uid}/destinations/seed-dest-pike-place`,
      data: destinationToFirebase({
        name: "Pike Place Market",
        seasonality: "Year-round",
        tripIds: [SEED_TRIP_ID],
      }),
    },
    {
      // Shape mirrors attachDestinationToStop (src/services/stop-destinations.ts),
      // which writes this doc without a converter.
      path: `${tripPath}/stops/${SEED_STOP_ID}/destinations/seed-dest-pike-place`,
      data: {
        destinationId: "seed-dest-pike-place",
        catalogUid: SEED_USERS.alex.uid,
        name: "Pike Place Market",
        stopId: SEED_STOP_ID,
        stopName: "Seattle",
        tripId: SEED_TRIP_ID,
        memberUids,
      },
    },
  ];
}
