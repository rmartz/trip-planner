import {
  transportationEntryId,
  transportationEntryToFirebase,
} from "@/lib/firebase/schema/transportation";
import { type TransportationEntry, TransportationStatus } from "@/lib/types";
import { addDays, type SeedDoc, tripPath } from "./sample-trip";
import { SEED_USERS } from "./seed-users";

const { alex, jordan, sam, taylor } = SEED_USERS;

/**
 * Rides there and home for the seeded trip. Getting there, Sam drives with
 * seats (Taylor rides along, Jordan has an offer); heading home nobody offers
 * seats, so Jordan leaves a one-ride gap. Morgan and Riley haven't replied.
 */
export const SEED_TRANSPORT_ENTRIES: Omit<TransportationEntry, "entryId">[] = [
  {
    direction: "there",
    offeredToUids: [jordan.uid],
    routeName: "I-5 from Portland",
    seatCount: 3,
    status: TransportationStatus.DrivingWithSeats,
    uid: sam.uid,
  },
  {
    direction: "there",
    ridingWithUid: sam.uid,
    routeName: "",
    status: TransportationStatus.RidingWith,
    uid: taylor.uid,
  },
  {
    direction: "there",
    routeName: "",
    status: TransportationStatus.NeedTransportation,
    uid: jordan.uid,
  },
  {
    direction: "there",
    routeName: "",
    status: TransportationStatus.FlyingOrOther,
    uid: alex.uid,
  },
  {
    direction: "home",
    routeName: "I-90 to Spokane",
    status: TransportationStatus.Driving,
    uid: alex.uid,
  },
  {
    direction: "home",
    routeName: "",
    status: TransportationStatus.NeedTransportation,
    uid: jordan.uid,
  },
  {
    direction: "home",
    routeName: "",
    status: TransportationStatus.FlyingOrOther,
    uid: sam.uid,
  },
];

export function transportDocs(now: Date): SeedDoc[] {
  return SEED_TRANSPORT_ENTRIES.map((entry) => ({
    path: `${tripPath}/transportation/${transportationEntryId(entry.uid, entry.direction)}`,
    data: {
      ...transportationEntryToFirebase(entry),
      updatedAt: addDays(now, -1),
    },
  }));
}
