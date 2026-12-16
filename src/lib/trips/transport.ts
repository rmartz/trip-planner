import {
  type TransportationEntry,
  TransportationStatus,
  type TransportDemand,
  type TransportDirection,
} from "@/lib/types/transportation";

/** Statuses members pick for themselves; `RidingWith` comes from a seat. */
export const SELF_TRANSPORT_STATUSES = [
  TransportationStatus.Driving,
  TransportationStatus.DrivingWithSeats,
  TransportationStatus.FlyingOrOther,
  TransportationStatus.NeedTransportation,
] as const;

export type SelfTransportStatus = (typeof SELF_TRANSPORT_STATUSES)[number];

export const MAX_TRANSPORT_SEAT_COUNT = 8;

/** Longest route note a driver can save. */
export const MAX_ROUTE_NAME_LENGTH = 120;

export interface OwnTransportStatusInput {
  /** Short note on the route, e.g. "I-90 from Spokane". */
  routeName?: string;
  /** Free seats; required when offering seats (`DrivingWithSeats`). */
  seatCount?: number;
  status: SelfTransportStatus;
}

export interface TransportDriverCapacity {
  offeredCount: number;
  riderCount: number;
  routeName: string;
  seatCount: number;
  uid: string;
}

export interface TransportDirectionSummary {
  demand: TransportDemand;
  direction: TransportDirection;
  drivers: TransportDriverCapacity[];
  /** Members who need a ride beyond the drivers' free seats. */
  gapCount: number;
}

/** Riders already in the driver's car for the direction. */
export function countRiders(
  driverUid: string,
  entries: TransportationEntry[],
): number {
  return entries.filter(
    (entry) =>
      entry.status === TransportationStatus.RidingWith &&
      entry.ridingWithUid === driverUid,
  ).length;
}

/**
 * Demand and supply for one direction. `memberIds` is everyone on the trip
 * (account and non-account); members without an entry count as "no reply",
 * and demand ignores entries of people no longer on the trip. A driver's
 * riders are counted over every entry for the direction, as the seat
 * transactions and members' free-seat figures count them, so the three agree.
 */
export function computeTransportSummary(
  direction: TransportDirection,
  memberIds: string[],
  entries: TransportationEntry[],
): TransportDirectionSummary {
  const members = new Set(memberIds);
  const inDirection = entries.filter((entry) => entry.direction === direction);
  const current = inDirection.filter((entry) => members.has(entry.uid));
  const countStatus = (...statuses: TransportationStatus[]) =>
    current.filter((entry) => statuses.includes(entry.status)).length;

  const demand: TransportDemand = {
    driving: countStatus(
      TransportationStatus.Driving,
      TransportationStatus.DrivingWithSeats,
    ),
    haveOwn: countStatus(TransportationStatus.FlyingOrOther),
    needRide: countStatus(TransportationStatus.NeedTransportation),
    noReply: members.size - current.length,
    riding: countStatus(TransportationStatus.RidingWith),
  };

  const drivers = current
    .filter((entry) => entry.status === TransportationStatus.DrivingWithSeats)
    .map((entry) => ({
      offeredCount: entry.offeredToUids?.length ?? 0,
      riderCount: countRiders(entry.uid, inDirection),
      routeName: entry.routeName,
      seatCount: entry.seatCount ?? 0,
      uid: entry.uid,
    }));

  const freeSeats = drivers.reduce(
    (total, driver) =>
      total + Math.max(0, driver.seatCount - driver.riderCount),
    0,
  );

  return {
    demand,
    direction,
    drivers,
    gapCount: Math.max(0, demand.needRide - freeSeats),
  };
}
