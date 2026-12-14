"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SAVE_TIMEOUT_MS } from "@/lib/constants";
import type { Activity, ActivityProposalInput } from "@/lib/types/activity";
import { pollsQueryKey } from "@/features/polls";

function activitiesQueryKey(tripId: string) {
  return ["activities", tripId] as const;
}

async function fetchActivities(tripId: string): Promise<Activity[]> {
  const response = await fetch(`/api/trips/${tripId}/activities`);
  if (!response.ok) throw new Error("Failed to fetch activities");
  const data = (await response.json()) as { activities: Activity[] };
  return data.activities;
}

export function useActivities(tripId: string) {
  return useQuery({
    queryKey: activitiesQueryKey(tripId),
    queryFn: () => fetchActivities(tripId),
    enabled: tripId.length > 0,
  });
}

async function sendProposal(
  url: string,
  method: "POST" | "PUT",
  body: object,
): Promise<string> {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(SAVE_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error("Failed to save activity");
  const data = (await response.json()) as { activityId: string };
  return data.activityId;
}

const REFETCH_WAIT_MS = 5_000;

/** A proposal changes both the activity list and its stop's poll options. */
function useInvalidateActivities(tripId: string) {
  const queryClient = useQueryClient();
  // Returned so the mutation stays pending until both refetches land, and a
  // reopened form never prefills from the stale list. The wait is capped, since
  // the form cannot be closed while the mutation is pending.
  return () =>
    Promise.race([
      Promise.all([
        queryClient.invalidateQueries({ queryKey: activitiesQueryKey(tripId) }),
        queryClient.invalidateQueries({ queryKey: pollsQueryKey(tripId) }),
      ]),
      new Promise((resolve) => setTimeout(resolve, REFETCH_WAIT_MS)),
    ]);
}

interface ProposeActivityInput {
  stopId: string;
  input: ActivityProposalInput;
}

export function useProposeActivity(tripId: string) {
  const invalidate = useInvalidateActivities(tripId);
  return useMutation({
    mutationFn: ({ input, stopId }: ProposeActivityInput) =>
      sendProposal(
        `/api/trips/${tripId}/stops/${stopId}/activities`,
        "POST",
        input,
      ),
    // Fail at once when offline: a paused save would lock the form silently.
    networkMode: "always",
    onSuccess: invalidate,
  });
}

interface UpdateActivityInput {
  stopId: string;
  activityId: string;
  input: ActivityProposalInput;
}

export function useUpdateActivity(tripId: string) {
  const invalidate = useInvalidateActivities(tripId);
  return useMutation({
    mutationFn: ({ activityId, input, stopId }: UpdateActivityInput) =>
      sendProposal(
        `/api/trips/${tripId}/stops/${stopId}/activities/${activityId}`,
        "PUT",
        input,
      ),
    // As in useProposeActivity.
    networkMode: "always",
    onSuccess: invalidate,
  });
}
