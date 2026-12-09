import { LodgingStatus } from "@/lib/types/lodging";
import type { LodgingRecord } from "@/lib/types/lodging";

/** Statuses members pick for themselves; `SharingWith` comes from an offer. */
export const SELF_LODGING_STATUSES = [
  LodgingStatus.NeedLodging,
  LodgingStatus.SecuredCapacity,
  LodgingStatus.SecuredPrivate,
] as const;

export type SelfLodgingStatus = (typeof SELF_LODGING_STATUSES)[number];

export const MAX_LODGING_GUEST_COUNT = 20;

export interface OwnLodgingStatusInput {
  /** Spare beds; required when hosting (`SecuredCapacity`). */
  guestCount?: number;
  status: SelfLodgingStatus;
}

export interface LodgingDemand {
  haveOwn: number;
  needLodging: number;
  noReply: number;
  sharing: number;
}

export interface LodgingHostCapacity {
  acceptedCount: number;
  guestCount: number;
  invitedCount: number;
  uid: string;
}

export interface LodgingOverview {
  demand: LodgingDemand;
  /** Members who still need a bed beyond the hosts' spare beds. */
  gapCount: number;
  hosts: LodgingHostCapacity[];
}

/** Guests already sharing with the host. */
export function countAcceptedGuests(
  hostUid: string,
  records: LodgingRecord[],
): number {
  return records.filter(
    (record) =>
      record.status === LodgingStatus.SharingWith &&
      record.sharingWithUid === hostUid,
  ).length;
}

/**
 * Lodging demand and supply for one stop. `memberIds` is everyone on the
 * trip (account and non-account); records of people no longer on the trip are
 * ignored, and members without a record count as "no reply".
 */
export function computeLodgingOverview(
  memberIds: string[],
  records: LodgingRecord[],
): LodgingOverview {
  const members = new Set(memberIds);
  const current = records.filter((record) => members.has(record.uid));
  const countStatus = (...statuses: LodgingStatus[]) =>
    current.filter((record) => statuses.includes(record.status)).length;

  const demand: LodgingDemand = {
    haveOwn: countStatus(
      LodgingStatus.SecuredPrivate,
      LodgingStatus.SecuredCapacity,
    ),
    needLodging: countStatus(LodgingStatus.NeedLodging),
    noReply: members.size - current.length,
    sharing: countStatus(LodgingStatus.SharingWith),
  };

  const hosts = current
    .filter((record) => record.status === LodgingStatus.SecuredCapacity)
    .map((record) => ({
      acceptedCount: countAcceptedGuests(record.uid, current),
      guestCount: record.guestCount ?? 0,
      invitedCount: record.invitedUids?.length ?? 0,
      uid: record.uid,
    }));

  const spareBeds = hosts.reduce(
    (total, host) => total + Math.max(0, host.guestCount - host.acceptedCount),
    0,
  );

  return {
    demand,
    gapCount: Math.max(0, demand.needLodging - spareBeds),
    hosts,
  };
}
