import { LodgingStatus } from "@/lib/types/lodging";

/** The invited uids on a host's lodging record, ignoring malformed entries. */
export function readInvitedUids(
  data: FirebaseFirestore.DocumentData | undefined,
): string[] {
  const invitedUids = data?.["invitedUids"] as unknown;
  return Array.isArray(invitedUids)
    ? invitedUids.filter((id): id is string => typeof id === "string")
    : [];
}

/**
 * Whether an invitation is still pending: the invitee is on the trip and still
 * needs a place. The host's guest picker and the stop-hosting withdrawal both
 * use this, so what the host is shown is what the server acts on.
 */
export function isPendingInvitee(
  isMember: boolean,
  lodgingStatus: unknown,
): boolean {
  return isMember && lodgingStatus === LodgingStatus.NeedLodging;
}

/** The host's invitations still pending, read inside a transaction. */
export async function readPendingInviteUids(
  tx: FirebaseFirestore.Transaction,
  tripRef: FirebaseFirestore.DocumentReference,
  lodgingRef: FirebaseFirestore.CollectionReference,
  invitedUids: string[],
): Promise<string[]> {
  const invitees = await Promise.all(
    invitedUids.map(async (id) => {
      const [member, lodging] = await Promise.all([
        tx.get(tripRef.collection("members").doc(id)),
        tx.get(lodgingRef.doc(id)),
      ]);
      return isPendingInvitee(member.exists, lodging.data()?.["status"])
        ? [id]
        : [];
    }),
  );
  return invitees.flat();
}
