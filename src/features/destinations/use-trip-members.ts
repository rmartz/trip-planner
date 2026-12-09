"use client";

import { useQueries } from "@tanstack/react-query";
import type { TripRole } from "@/lib/types/trip";

export interface TripMemberWireFormat {
  uid: string;
  role: TripRole;
  displayName: string | undefined;
}

interface TripMembersResponse {
  accountMembers: TripMemberWireFormat[];
}

async function fetchTripMembers(
  tripId: string,
): Promise<TripMemberWireFormat[]> {
  const response = await fetch(`/api/trips/${tripId}/members`);
  if (!response.ok) throw new Error("Failed to fetch trip members");
  return ((await response.json()) as TripMembersResponse).accountMembers;
}

/**
 * Loads the account members of each trip while `enabled`. Re-enabling after a
 * failure refetches, so closing and reopening a view retries.
 */
export function useTripMembers(tripIds: string[], enabled: boolean) {
  const results = useQueries({
    queries: tripIds.map((tripId) => ({
      queryKey: ["trip-members", tripId],
      queryFn: () => fetchTripMembers(tripId),
      enabled,
    })),
  });

  const membersByTripId: Record<string, TripMemberWireFormat[]> = {};
  results.forEach((result, index) => {
    const tripId = tripIds[index];
    if (tripId !== undefined && result.data !== undefined) {
      membersByTripId[tripId] = result.data;
    }
  });

  return {
    membersByTripId,
    isError: results.some((result) => result.isError),
    isLoading: results.some((result) => result.isPending),
  };
}
