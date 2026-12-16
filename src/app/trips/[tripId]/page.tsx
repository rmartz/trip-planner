"use client";

import { useParams } from "next/navigation";
import { TripShell, useTrip } from "@/features/trips";
import { TripOverviewPageView } from "./TripOverviewPageView";
import { TRIP_OVERVIEW_PAGE_COPY } from "./TripOverviewPageView.copy";

export default function TripOverviewPage() {
  const params = useParams<{ tripId: string }>();
  const tripId = params.tripId;

  const { data: trip, isLoading, isError } = useTrip(tripId);
  return (
    <TripShell
      tripId={tripId}
      parent={{ href: "/trips", label: TRIP_OVERVIEW_PAGE_COPY.backLabel }}
    >
      <TripOverviewPageView
        trip={trip}
        isLoading={isLoading}
        isError={isError}
        lodgingGapCount={trip?.gapCount}
        transportGapCount={trip?.transportGapCount}
      />
    </TripShell>
  );
}
