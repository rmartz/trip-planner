"use client";

import { useQuery } from "@tanstack/react-query";
import type { TransportDirectionSummary } from "@/lib/trips/transport";
import type { TransportationEntry } from "@/lib/types/transportation";

export interface TransportOverviewData {
  directions: TransportDirectionSummary[];
  entries: TransportationEntry[];
  nonAccountMemberIds: string[];
}

export interface MemberTransportData {
  entries: TransportationEntry[];
  seatsLeftByEntryId: Record<string, number>;
}

export const transportQueryKeys = {
  member: (tripId: string) => ["transport", tripId] as const,
  offers: (tripId: string) => ["transport-offers", tripId] as const,
  overview: (tripId: string) => ["transport-overview", tripId] as const,
};

async function fetchJson<T>(url: string, what: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${what} (${String(response.status)})`);
  }
  return (await response.json()) as T;
}

/** The member's own entries plus the drivers offering them a seat. */
export function useMemberTransport(tripId: string) {
  return useQuery({
    queryKey: transportQueryKeys.member(tripId),
    queryFn: () =>
      fetchJson<MemberTransportData>(
        `/api/trips/${tripId}/transport`,
        "transport",
      ),
  });
}

/**
 * Demand and supply for both directions. Planners only, so callers enable it
 * only for Planners; guests never request it.
 */
export function useTransportOverview(tripId: string, enabled = false) {
  return useQuery({
    queryKey: transportQueryKeys.overview(tripId),
    queryFn: () =>
      fetchJson<TransportOverviewData>(
        `/api/trips/${tripId}/transport/summaries`,
        "transport overview",
      ),
    enabled,
  });
}
