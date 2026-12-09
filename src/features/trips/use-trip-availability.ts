"use client";

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { TripAvailability } from "@/lib/types/trip-availability";

interface TripAvailabilityResponse {
  availability: TripAvailability[];
}

async function fetchTripAvailability(
  tripId: string,
): Promise<TripAvailability[]> {
  const response = await fetch(`/api/trips/${tripId}/availability`);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch trip availability (${String(response.status)})`,
    );
  }
  return ((await response.json()) as TripAvailabilityResponse).availability;
}

async function putMyTripAvailability(
  tripId: string,
  availableDates: string[],
): Promise<void> {
  const response = await fetch(`/api/trips/${tripId}/availability`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ availableDates }),
  });
  if (!response.ok) {
    throw new Error(`Failed to save availability (${String(response.status)})`);
  }
}

export function tripAvailabilityQueryOptions(tripId: string) {
  return queryOptions({
    queryKey: ["trip-availability", tripId],
    queryFn: () => fetchTripAvailability(tripId),
  });
}

export function useTripAvailability(tripId: string) {
  return useQuery({
    ...tripAvailabilityQueryOptions(tripId),
    enabled: tripId.length > 0,
  });
}

/** Replaces `availableDates` for `uid` in a cached availability list. */
export function withMyAvailableDates(
  availability: readonly TripAvailability[],
  uid: string,
  tripId: string,
  availableDates: string[],
): TripAvailability[] {
  const others = availability.filter((entry) => entry.uid !== uid);
  return [...others, { uid, tripId, availableDates }];
}

/**
 * Saves the signed-in member's available dates. The cache is updated
 * optimistically so the grid responds at once, and rolled back if the save
 * fails. Saves for one trip share a mutation scope, so they reach the server
 * in order. The cache is refetched only once the last queued save settles, so
 * a refetch can't overwrite a newer optimistic change that is still queued.
 */
export function useSetMyTripAvailability(tripId: string, uid: string) {
  const queryClient = useQueryClient();
  const { queryKey } = tripAvailabilityQueryOptions(tripId);
  const mutationKey = ["set-my-trip-availability", tripId];
  return useMutation({
    mutationKey,
    scope: { id: `trip-availability-${tripId}` },
    mutationFn: (availableDates: string[]) =>
      putMyTripAvailability(tripId, availableDates),
    onMutate: async (availableDates) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (current) =>
        withMyAvailableDates(current ?? [], uid, tripId, availableDates),
      );
      return { previous };
    },
    onError: (_error, _availableDates, context) => {
      // A later save is still queued and its optimistic state is newer than
      // this snapshot; leave it, and let the final refetch reconcile.
      if (queryClient.isMutating({ mutationKey }) > 1) return;
      queryClient.setQueryData(queryKey, context?.previous);
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey }) <= 1) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}
