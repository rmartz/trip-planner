"use client";

import { useStops } from "@/hooks/use-stops";

/**
 * The trip's single stop. MVP trips are single-destination (#684), so pages
 * that hang data off a stop (lodging, schedules, expense pre-fill) resolve it
 * here instead of showing a stop picker. Older trips with several stops still
 * load; the first stop by `order` is used.
 */
export function useTripStop(tripId: string) {
  const query = useStops(tripId);
  return {
    ...query,
    role: query.data?.role ?? undefined,
    stop: query.data?.stops[0],
  };
}
