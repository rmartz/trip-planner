import { LodgingStatus } from "@/lib/types/lodging";
import type { LodgingRecord } from "@/lib/types/lodging";
import type { Stop } from "@/lib/types/trip";
import type { LodgingOverview } from "@/lib/trips/lodging";
import {
  LodgingGuestOfferStatus,
  type LodgingGuestStopSummary,
} from "./LodgingGuestOverviewView";
import {
  type LodgingStopSummary,
  LodgingVisibility,
} from "./LodgingPlannerOverviewView";

export interface LodgingMemberName {
  name: string;
  /** Set for non-account members, who Planners mark as sorted on their own. */
  nonAccount?: boolean;
  uid: string;
}

const HAS_OWN_PLACE: LodgingStatus[] = [
  LodgingStatus.SecuredCapacity,
  LodgingStatus.SecuredPrivate,
];

/**
 * The offers a member sees: hosts who invited them (while they need a place)
 * or the host they're staying with (accepted).
 */
export function makeGuestStopSummary(
  stop: Stop,
  records: LodgingRecord[],
  currentUid: string | undefined,
  namesByUid: Map<string, string>,
): LodgingGuestStopSummary {
  const own = records.find((record) => record.uid === currentUid);
  return {
    offers: records
      .filter((record) => record.uid !== currentUid)
      .filter((record) => record.status === LodgingStatus.SecuredCapacity)
      .map((host) => ({
        bedCount: host.guestCount,
        hostName: namesByUid.get(host.uid) ?? host.uid,
        offerId: host.uid,
        offerLabel: stop.name,
        status:
          own?.sharingWithUid === host.uid
            ? LodgingGuestOfferStatus.Accepted
            : LodgingGuestOfferStatus.Pending,
      })),
    sortedOwnLodging: own !== undefined && HAS_OWN_PLACE.includes(own.status),
    stop,
  };
}

/** Demand, spare beds per host, and non-account members' sorted-own state. */
export function makePlannerStopSummary(
  stop: Stop,
  overview: LodgingOverview & { records: LodgingRecord[] },
  members: LodgingMemberName[],
): LodgingStopSummary {
  const namesByUid = new Map(
    members.map((member) => [member.uid, member.name]),
  );
  const statusByUid = new Map(
    overview.records.map((record) => [record.uid, record.status]),
  );
  return {
    demand: overview.demand,
    nonAccountMembers: members
      .filter((member) => member.nonAccount === true)
      .map((member) => ({
        memberId: member.uid,
        name: member.name,
        sortedOwnLodging:
          statusByUid.get(member.uid) === LodgingStatus.SecuredPrivate,
      })),
    stop,
    supply: overview.hosts.map((host) => ({
      bedCount: Math.max(0, host.guestCount - host.acceptedCount),
      hostName: namesByUid.get(host.uid) ?? host.uid,
      inviteeCount: host.invitedCount,
      offerLabel: namesByUid.get(host.uid) ?? host.uid,
      visibility: LodgingVisibility.InviteOnly,
    })),
  };
}
