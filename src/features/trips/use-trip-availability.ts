"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

export function tripAvailabilityQueryKey(tripId: string) {
  return ["trip-availability", tripId] as const;
}

export function tripAvailabilityQueryOptions(tripId: string) {
  return {
    queryKey: tripAvailabilityQueryKey(tripId),
    queryFn: () => fetchTripAvailability(tripId),
  } as const;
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
 * fails. Saves for one trip share a mutation scope, so they run in order and a
 * slow earlier save can't overwrite a later one.
 */
export function useSetMyTripAvailability(tripId: string, uid: string) {
  const queryClient = useQueryClient();
  const queryKey = tripAvailabilityQueryKey(tripId);
  return useMutation({
    scope: { id: `trip-availability-${tripId}` },
    mutationFn: (availableDates: string[]) =>
      putMyTripAvailability(tripId, availableDates),
    onMutate: async (availableDates) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<TripAvailability[]>(queryKey);
      queryClient.setQueryData<TripAvailability[]>(queryKey, (current) =>
        withMyAvailableDates(current ?? [], uid, tripId, availableDates),
      );
      return { previous };
    },
    onError: (_error, _availableDates, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });
}
