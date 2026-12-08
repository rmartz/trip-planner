import type { DocumentData } from "firebase-admin/firestore";
import { destinationToFirebase } from "@/lib/firebase/schema/destination";
import { nonAccountMemberToFirebase } from "@/lib/firebase/schema/non-account-member";
import {
  legToFirebase,
  stopToFirebase,
  tripMemberToFirebase,
  tripToFirebase,
} from "@/lib/firebase/schema/trip";
import { SEED_USER_LIST, SEED_USERS } from "./seed-users";

/** One Firestore document to write, addressed by its full slash path. */
export interface SeedDoc {
  path: string;
  data: DocumentData;
}

export const SEED_TRIP_ID = "seed-pacific-coast";
export const SEED_STOP_IDS = {
  portland: "seed-stop-portland",
  sanFrancisco: "seed-stop-san-francisco",
  seattle: "seed-stop-seattle",
} as const;
export const SEED_LEG_IDS = {
  portlandToSanFrancisco: "seed-leg-portland-sf",
  seattleToPortland: "seed-leg-seattle-portland",
} as const;
export const SEED_NON_ACCOUNT_MEMBER_ID = "seed-nam-riley";

const DAY_MS = 24 * 60 * 60 * 1000;

/** A date `days` after `start`, so the trip always sits in the near future. */
export function addDays(start: Date, days: number): Date {
  return new Date(start.getTime() + days * DAY_MS);
}

export const tripPath = `trips/${SEED_TRIP_ID}`;

/** Sorted account-member uids, identical on every trip-scoped doc (member-uids-fan-out). */
export const SEED_MEMBER_UIDS: string[] = SEED_USER_LIST.map(
  (user) => user.uid,
).sort();

/**
 * The trip skeleton: the trip, its members, three stops and the two legs
 * between them, a non-account member and a catalog destination attached to a
 * stop. `tripStart` is the first day of the trip.
 */
export function buildTripDocs(now: Date, tripStart: Date): SeedDoc[] {
  const memberUids = SEED_MEMBER_UIDS;
  const stops = [
    { id: SEED_STOP_IDS.seattle, name: "Seattle", from: 0, to: 3 },
    { id: SEED_STOP_IDS.portland, name: "Portland", from: 3, to: 6 },
    { id: SEED_STOP_IDS.sanFrancisco, name: "San Francisco", from: 6, to: 9 },
  ];
  const legs = [
    {
      id: SEED_LEG_IDS.seattleToPortland,
      from: SEED_STOP_IDS.seattle,
      to: SEED_STOP_IDS.portland,
      name: "Seattle → Portland",
      notes: "I-5 south, about three hours.",
    },
    {
      id: SEED_LEG_IDS.portlandToSanFrancisco,
      from: SEED_STOP_IDS.portland,
      to: SEED_STOP_IDS.sanFrancisco,
      name: "Portland → San Francisco",
      notes: undefined,
    },
  ];

  return [
    {
      path: tripPath,
      data: tripToFirebase({
        name: "Pacific Coast Road Trip",
        startDate: tripStart,
        endDate: addDays(tripStart, 9),
        createdAt: addDays(now, -14),
        createdBy: SEED_USERS.alex.uid,
        memberUids,
        inviteToken: "seed-invite-token",
      }),
    },
    ...SEED_USER_LIST.map((user, index) => ({
      path: `${tripPath}/members/${user.uid}`,
      data: tripMemberToFirebase({
        uid: user.uid,
        role: user.role,
        joinedAt: addDays(now, index - 14),
        memberUids,
      }),
    })),
    ...stops.map((stop, order) => ({
      path: `${tripPath}/stops/${stop.id}`,
      data: stopToFirebase({
        name: stop.name,
        startDate: addDays(tripStart, stop.from),
        endDate: addDays(tripStart, stop.to),
        order,
        memberUids,
      }),
    })),
    ...legs.map((leg, order) => ({
      path: `${tripPath}/legs/${leg.id}`,
      data: legToFirebase({
        fromStopId: leg.from,
        toStopId: leg.to,
        name: leg.name,
        notes: leg.notes,
        order,
        memberUids,
        isActive: true,
      }),
    })),
    {
      path: `${tripPath}/nonAccountMembers/${SEED_NON_ACCOUNT_MEMBER_ID}`,
      data: nonAccountMemberToFirebase({
        name: "Riley Patel",
        proxiedBy: SEED_USERS.jordan.uid,
        proxiedByName: SEED_USERS.jordan.displayName,
        claimToken: "seed-claim-riley",
        claimedBy: undefined,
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
      path: `${tripPath}/stops/${SEED_STOP_IDS.seattle}/destinations/seed-dest-pike-place`,
      data: {
        destinationId: "seed-dest-pike-place",
        catalogUid: SEED_USERS.alex.uid,
        name: "Pike Place Market",
        stopId: SEED_STOP_IDS.seattle,
        stopName: "Seattle",
        tripId: SEED_TRIP_ID,
        memberUids,
      },
    },
  ];
}
