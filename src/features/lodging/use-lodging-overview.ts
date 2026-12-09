"use client";

import { useQuery } from "@tanstack/react-query";
import type { LodgingOverview } from "@/lib/trips/lodging";
import type { LodgingRecord } from "@/lib/types/lodging";

export interface LodgingOverviewData extends LodgingOverview {
  records: LodgingRecord[];
}

interface LodgingOverviewJson extends LodgingOverview {
  records: (Omit<LodgingRecord, "updatedAt"> & { updatedAt: string })[];
}

async function fetchLodgingOverview(
  tripId: string,
  stopId: string,
): Promise<LodgingOverviewData> {
  const response = await fetch(
    `/api/trips/${tripId}/stops/${stopId}/lodging/overview`,
  );
  if (!response.ok) {
    throw new Error(
      `Failed to fetch lodging overview (${String(response.status)})`,
    );
  }
  const data = (await response.json()) as LodgingOverviewJson;
  return {
    ...data,
    records: data.records.map((record) => ({
      ...record,
      updatedAt: new Date(record.updatedAt),
    })),
  };
}

export function lodgingOverviewQueryKey(tripId: string, stopId: string) {
  return ["lodging-overview", tripId, stopId] as const;
}

/** Every lodging record for the stop with demand and supply (Planners). */
export function useLodgingOverview(
  tripId: string,
  stopId: string | undefined,
  enabled = false,
) {
  return useQuery({
    queryKey: lodgingOverviewQueryKey(tripId, stopId ?? ""),
    queryFn: () => fetchLodgingOverview(tripId, stopId ?? ""),
    enabled: enabled && stopId !== undefined,
  });
}
