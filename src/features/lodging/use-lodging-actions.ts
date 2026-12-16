"use client";

import { useQueryClient } from "@tanstack/react-query";
import type { OwnLodgingStatusInput } from "@/lib/trips/lodging";
import { LODGING_ACTIONS_COPY } from "./use-lodging-actions.copy";
import { lodgingInviteesQueryKey } from "./use-lodging-invitees";
import { lodgingOverviewQueryKey } from "./use-lodging-overview";

async function sendJson(url: string, method: string, body: unknown) {
  const response = await fetch(url, {
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
    method,
  });
  if (!response.ok) {
    let message = LODGING_ACTIONS_COPY.requestFailed(response.status);
    try {
      const data = (await response.json()) as { error?: string };
      message = data.error ?? message;
    } catch {
      // Keep the status-based message when the body isn't JSON.
    }
    throw new Error(message);
  }
}

/**
 * Lodging writes for the current member. Each resolves once the server has
 * saved the change and the lodging, overview and trip queries are refreshed;
 * it rejects with the server's message on failure.
 */
export function useLodgingActions(tripId: string) {
  const queryClient = useQueryClient();

  async function refresh(stopId: string) {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["lodging", tripId, stopId] }),
      queryClient.invalidateQueries({
        queryKey: lodgingOverviewQueryKey(tripId, stopId),
      }),
      // Marked stale but not refetched here: a host who just stopped hosting
      // still has the guest picker mounted until the page re-renders, and the
      // server refuses invitees to a non-host. It refetches when next used.
      queryClient.invalidateQueries({
        queryKey: lodgingInviteesQueryKey(tripId, stopId),
        refetchType: "none",
      }),
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] }),
    ]);
  }

  return {
    respondToOffer: async (
      stopId: string,
      hostUid: string,
      accept: boolean,
    ) => {
      await sendJson(
        `/api/trips/${tripId}/stops/${stopId}/lodging/offers/${hostUid}`,
        "POST",
        { accept },
      );
      await refresh(stopId);
    },
    saveOwnStatus: async (stopId: string, input: OwnLodgingStatusInput) => {
      await sendJson(
        `/api/trips/${tripId}/stops/${stopId}/lodging`,
        "PUT",
        input,
      );
      await refresh(stopId);
    },
    setMemberSortedOwn: async (
      stopId: string,
      memberId: string,
      sortedOwn: boolean,
    ) => {
      await sendJson(
        `/api/trips/${tripId}/stops/${stopId}/members/${memberId}/lodging-status`,
        "PUT",
        { sortedOwn },
      );
      await refresh(stopId);
    },
  };
}
