import type { DocumentData } from "firebase/firestore";
import {
  TRANSPORT_DIRECTIONS,
  type TransportationEntry,
  TransportationStatus,
  type TransportDirection,
} from "@/lib/types/transportation";
import { toEnumWithDefault } from "./helpers";

/** Entry doc id under `trips/{tripId}/transportation`: one per member and direction. */
export function transportationEntryId(
  uid: string,
  direction: TransportDirection,
): string {
  return `${uid}_${direction}`;
}

export function isTransportDirection(
  value: unknown,
): value is TransportDirection {
  return TRANSPORT_DIRECTIONS.some((direction) => direction === value);
}

/**
 * Converts an entry doc, or returns `undefined` for an entry without a
 * direction (legacy leg-keyed entries, which the single-destination MVP no
 * longer reads).
 */
export function firebaseToTransportationEntry(
  entryId: string,
  data: DocumentData,
): TransportationEntry | undefined {
  const direction = data["direction"] as unknown;
  const uid = data["uid"] as unknown;
  if (!isTransportDirection(direction) || typeof uid !== "string") {
    return undefined;
  }
  const offeredToUids = data["offeredToUids"] as unknown;
  return {
    direction,
    entryId,
    uid,
    status: toEnumWithDefault(
      TransportationStatus,
      data["status"],
      TransportationStatus.NeedTransportation,
      "status",
    ),
    routeName: (data["routeName"] as string | undefined) ?? "",
    ...(data["seatCount"] !== undefined && {
      seatCount: data["seatCount"] as number,
    }),
    ...(Array.isArray(offeredToUids) &&
      offeredToUids.every((u): u is string => typeof u === "string") && {
        offeredToUids,
      }),
    ...(data["ridingWithUid"] !== undefined && {
      ridingWithUid: data["ridingWithUid"] as string,
    }),
  };
}

export function transportationEntryToFirebase(
  entry: Omit<TransportationEntry, "entryId">,
): {
  direction: TransportDirection;
  offeredToUids?: string[];
  ridingWithUid?: string;
  routeName: string;
  seatCount?: number;
  status: TransportationStatus;
  uid: string;
} {
  return {
    direction: entry.direction,
    routeName: entry.routeName,
    status: entry.status,
    uid: entry.uid,
    ...(entry.offeredToUids !== undefined && {
      offeredToUids: entry.offeredToUids,
    }),
    ...(entry.ridingWithUid !== undefined && {
      ridingWithUid: entry.ridingWithUid,
    }),
    ...(entry.seatCount !== undefined && { seatCount: entry.seatCount }),
  };
}
