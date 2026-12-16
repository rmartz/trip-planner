"use client";

import { useParams, useRouter } from "next/navigation";
import {
  ScreenDestinationsTripView,
  useTripDestinations,
} from "@/features/destinations";
import { TripShell } from "@/features/trips";
import { DESTINATIONS_TRIP_PAGE_COPY } from "./DestinationsTripPageView.copy";

export default function DestinationsTripPage() {
  const params = useParams<{ tripId: string }>();
  const router = useRouter();
  const tripId = params.tripId;

  const {
    data: destinations,
    isLoading,
    isError,
  } = useTripDestinations(tripId);

  return (
    <TripShell
      tripId={tripId}
      pageTitle={DESTINATIONS_TRIP_PAGE_COPY.pageTitle}
      onBack={() => {
        router.push(`/trips/${tripId}`);
      }}
    >
      <ScreenDestinationsTripView
        tripId={tripId}
        destinations={destinations ?? []}
        isLoading={isLoading}
        isError={isError}
        onBack={() => {
          router.push(`/trips/${tripId}`);
        }}
        onAdd={() => {
          router.push(`/destinations`);
        }}
      />
    </TripShell>
  );
}
