"use client";

import { useParams } from "next/navigation";
import { useStops } from "@/hooks/use-stops";
import { ScheduleBuilder } from "../../ScheduleBuilder";
import { SCHEDULE_BUILDER_PAGE_COPY } from "../../ScheduleBuilderPage.copy";
import { TripShell } from "@/features/trips";
import { SCHEDULE_PAGE_COPY } from "../../SchedulePageView.copy";

export default function ScheduleBuilderPage() {
  const params = useParams<{ tripId: string; stopId: string }>();
  const tripId = params.tripId;
  const stopId = params.stopId;

  const { data } = useStops(tripId);
  const stop = data?.stops.find((s) => s.stopId === stopId);

  return (
    <TripShell
      tripId={tripId}
      pageTitle={SCHEDULE_BUILDER_PAGE_COPY.pageTitle}
      parent={{
        href: `/trips/${tripId}/schedule`,
        label: SCHEDULE_PAGE_COPY.pageTitle,
      }}
    >
      <ScheduleBuilder
        tripId={tripId}
        stopId={stopId}
        stopName={stop?.name ?? SCHEDULE_BUILDER_PAGE_COPY.unknownStop}
      />
    </TripShell>
  );
}
