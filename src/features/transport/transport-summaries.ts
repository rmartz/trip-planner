import {
  TRANSPORT_DIRECTIONS,
  type TransportationEntry,
  TransportationStatus,
} from "@/lib/types/transportation";
import type { TransportGuestDirectionSummary } from "./TransportGuestOverviewView";
import type { TransportPlannerDirectionSummary } from "./TransportPlannerOverviewView";
import type {
  MemberTransportData,
  TransportOverviewData,
} from "./use-transport";

export interface TransportMemberName {
  name: string;
  /** Set for non-account members, who Planners mark as making their own way. */
  nonAccount?: boolean;
  uid: string;
}

/** The seat offers a member sees in each direction. */
export function makeGuestDirectionSummaries(
  data: MemberTransportData,
  currentUid: string | undefined,
  namesByUid: Map<string, string>,
): TransportGuestDirectionSummary[] {
  return TRANSPORT_DIRECTIONS.map((direction) => {
    const own = data.entries.find(
      (entry) => entry.uid === currentUid && entry.direction === direction,
    );
    return {
      direction,
      offers: data.entries
        .filter(
          (entry) =>
            entry.direction === direction &&
            entry.uid !== currentUid &&
            entry.status === TransportationStatus.DrivingWithSeats,
        )
        .map((driver) => ({
          driverName: namesByUid.get(driver.uid) ?? driver.uid,
          driverUid: driver.uid,
          routeName: driver.routeName,
          seatsLeft: data.seatsLeftByEntryId[driver.entryId] ?? 0,
          status: own?.ridingWithUid === driver.uid ? "riding" : "pending",
        })),
    };
  });
}

function findEntry(
  entries: TransportationEntry[],
  uid: string,
  direction: TransportationEntry["direction"],
) {
  return entries.find(
    (entry) => entry.uid === uid && entry.direction === direction,
  );
}

/** Demand, drivers' free seats and non-account members for each direction. */
export function makePlannerDirectionSummaries(
  overview: TransportOverviewData,
  members: TransportMemberName[],
): TransportPlannerDirectionSummary[] {
  const namesByUid = new Map(
    members.map((member) => [member.uid, member.name]),
  );
  return overview.directions.map((summary) => ({
    demand: summary.demand,
    direction: summary.direction,
    drivers: summary.drivers.map((driver) => ({
      driverName: namesByUid.get(driver.uid) ?? driver.uid,
      offeredCount: driver.offeredCount,
      routeName: driver.routeName,
      seatCount: driver.seatCount,
      seatsLeft: Math.max(0, driver.seatCount - driver.riderCount),
      uid: driver.uid,
    })),
    gapCount: summary.gapCount,
    nonAccountMembers: overview.nonAccountMemberIds.map((memberId) => ({
      memberId,
      name: namesByUid.get(memberId) ?? memberId,
      sortedOwnTransport:
        findEntry(overview.entries, memberId, summary.direction)?.status ===
        TransportationStatus.FlyingOrOther,
    })),
  }));
}
