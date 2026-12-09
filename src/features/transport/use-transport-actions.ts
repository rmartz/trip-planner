"use client";

import { useQueryClient } from "@tanstack/react-query";
import type { OwnTransportStatusInput } from "@/lib/trips/transport";
import type { TransportDirection } from "@/lib/types/transportation";
import { transportQueryKeys } from "./use-transport";

async function sendTransportJson(url: string, method: string, body: unknown) {
  const response = await fetch(url, {
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
    method,
  });
  if (!response.ok) {
    let message = `Request failed (${String(response.status)})`;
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
 * Transport writes for the current member. Each resolves once the server has
 * saved the change and the transport and trip queries are refreshed; it
 * rejects with the server's message on failure.
 */
export function useTransportActions(tripId: string) {
  const queryClient = useQueryClient();
  const base = `/api/trips/${tripId}/transport`;

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: transportQueryKeys.member(tripId),
      }),
      queryClient.invalidateQueries({
        queryKey: transportQueryKeys.overview(tripId),
      }),
      queryClient.invalidateQueries({
        queryKey: transportQueryKeys.offers(tripId),
      }),
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] }),
    ]);
  }

  return {
    respondToSeat: async (
      direction: TransportDirection,
      driverUid: string,
      accept: boolean,
    ) => {
      await sendTransportJson(
        `${base}/${direction}/seats/${driverUid}`,
        "POST",
        { accept },
      );
      await refresh();
    },
    saveOwnStatus: async (
      direction: TransportDirection,
      input: OwnTransportStatusInput,
    ) => {
      await sendTransportJson(`${base}/${direction}`, "PUT", input);
      await refresh();
    },
    setMemberSortedOwn: async (
      direction: TransportDirection,
      memberId: string,
      sorted: boolean,
    ) => {
      await sendTransportJson(
        `${base}/${direction}/members/${memberId}`,
        "PUT",
        { sorted },
      );
      await refresh();
    },
    setSeatOffers: async (
      direction: TransportDirection,
      offeredToUids: string[],
      previousOfferedToUids: string[],
    ) => {
      await sendTransportJson(`${base}/${direction}/offers`, "PUT", {
        offeredToUids,
        previousOfferedToUids,
      });
      await refresh();
    },
  };
}
