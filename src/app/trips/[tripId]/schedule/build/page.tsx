"use client";

import { useParams, useRouter } from "next/navigation";
import { AppShell } from "@/features/nav";
import { useTripStop } from "@/features/trips";
import { ScheduleBuilder } from "../ScheduleBuilder";
import { SCHEDULE_BUILDER_PAGE_COPY } from "../ScheduleBuilderPage.copy";

/**
 * The schedule builder for the trip's single stop (#678), so no stop picker
 * or stop id in the URL is needed.
 */
export default function TripScheduleBuilderPage() {
  const params = useParams<{ tripId: string }>();
  const router = useRouter();
  const tripId = params.tripId;
  const { stop } = useTripStop(tripId);

  return (
    <AppShell
      header={{
        variant: "drilled",
        title: SCHEDULE_BUILDER_PAGE_COPY.pageTitle,
        onBack: () => {
          router.push(`/trips/${tripId}/schedule`);
        },
      }}
    >
      {stop !== undefined && (
        <ScheduleBuilder
          tripId={tripId}
          stopId={stop.stopId}
          stopName={stop.name}
        />
      )}
    </AppShell>
  );
}
