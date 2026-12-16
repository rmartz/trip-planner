export interface LodgingInviteesResponse {
  candidateUids: string[];
  /** The host's invitations still pending: invitees who still need a place. */
  invitedUids: string[];
}

async function fetchLodgingInvitees(
  tripId: string,
  stopId: string,
): Promise<LodgingInviteesResponse> {
  const response = await fetch(
    `/api/trips/${tripId}/stops/${stopId}/lodging/invitees`,
  );
  if (!response.ok) {
    throw new Error(
      `Failed to fetch lodging invitees (${String(response.status)})`,
    );
  }

  return (await response.json()) as LodgingInviteesResponse;
}

/** A host's invitable members and pending invitations at a stop. */
export function lodgingInviteesQueryOptions(tripId: string, stopId: string) {
  return {
    queryFn: () => fetchLodgingInvitees(tripId, stopId),
    queryKey: ["lodging-invitees", tripId, stopId],
  } as const;
}
