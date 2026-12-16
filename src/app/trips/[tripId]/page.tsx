"use client";

import { useParams, useRouter } from "next/navigation";
import { TripShell, useTrip } from "@/features/trips";
import { TripOverviewPageView } from "./TripOverviewPageView";

export default function TripOverviewPage() {
  const params = useParams<{ tripId: string }>();
  const router = useRouter();
  const tripId = params.tripId;

  const { data: trip, isLoading, isError } = useTrip(tripId);
  return (
    <TripShell
      tripId={tripId}
      onBack={() => {
        router.back();
      }}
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
