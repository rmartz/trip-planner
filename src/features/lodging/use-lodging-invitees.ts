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

/** The cache key of a host's invitees at a stop, for queries and invalidation. */
export function lodgingInviteesQueryKey(tripId: string, stopId: string) {
  return ["lodging-invitees", tripId, stopId] as const;
}

/** A host's invitable members and pending invitations at a stop. */
export function lodgingInviteesQueryOptions(tripId: string, stopId: string) {
  return {
    queryFn: () => fetchLodgingInvitees(tripId, stopId),
    queryKey: lodgingInviteesQueryKey(tripId, stopId),
  } as const;
}
