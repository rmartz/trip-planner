"use client";

import { useParams } from "next/navigation";
import { TripShell, useTripStop } from "@/features/trips";
import { ScheduleBuilder } from "../ScheduleBuilder";
import { SCHEDULE_BUILDER_PAGE_COPY } from "../ScheduleBuilderPage.copy";
import { SCHEDULE_PAGE_COPY } from "../SchedulePageView.copy";

/**
 * The schedule builder for the trip's single stop (#678), so no stop picker
 * or stop id in the URL is needed.
 */
export default function TripScheduleBuilderPage() {
  const params = useParams<{ tripId: string }>();
  const tripId = params.tripId;
  const { stop } = useTripStop(tripId);

  return (
    <TripShell
      tripId={tripId}
      pageTitle={SCHEDULE_BUILDER_PAGE_COPY.pageTitle}
      parent={{
        href: `/trips/${tripId}/schedule`,
        label: SCHEDULE_PAGE_COPY.pageTitle,
      }}
    >
      {stop !== undefined && (
        <ScheduleBuilder
          tripId={tripId}
          stopId={stop.stopId}
          stopName={stop.name}
        />
      )}
    </TripShell>
  );
}
