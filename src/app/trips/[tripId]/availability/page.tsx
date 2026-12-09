"use client";

import { useParams, useRouter } from "next/navigation";
import { AppShell } from "@/features/nav";
import {
  useSetMyTripAvailability,
  useTrip,
  useTripAvailability,
  useTripMembers,
  useTrips,
} from "@/features/trips";
import { useAuth } from "@/hooks/use-auth";
import { useUnavailableRanges } from "@/hooks/use-unavailable-ranges";
import {
  AvailabilityPageView,
  type AvailabilitySaveStatus,
} from "./AvailabilityPageView";
import { AVAILABILITY_PAGE_COPY } from "./AvailabilityPageView.copy";

export default function AvailabilityPage() {
  const params = useParams<{ tripId: string }>();
  const router = useRouter();
  const tripId = params.tripId;
  const { user, loading: isAuthLoading } = useAuth();
  const uid = user?.uid ?? "";

  const trip = useTrip(tripId);
  const trips = useTrips();
  const ranges = useUnavailableRanges();
  const availability = useTripAvailability(tripId);
  const members = useTripMembers(tripId);
  const saveMyDates = useSetMyTripAvailability(tripId, uid);

  // Member names only label who hasn't responded, so a failed members fetch
  // must not block the grid; the responses view falls back to a placeholder.
  const requiredQueries = [trip, trips, ranges, availability];
  const isLoading =
    isAuthLoading ||
    members.isLoading ||
    requiredQueries.some((q) => q.isLoading);
  const isError = requiredQueries.some((q) => q.isError);

  // Exclude the current trip from "currentUserTrips" so a personal block
  // overlapping this trip's window is not flagged as overlapping itself.
  const currentUserTrips = trips.data?.filter((t) => t.tripId !== tripId) ?? [];

  const saveStatus: AvailabilitySaveStatus = saveMyDates.isPending
    ? "saving"
    : saveMyDates.isError
      ? "error"
      : saveMyDates.isSuccess
        ? "saved"
        : "idle";

  return (
    <AppShell
      header={{
        variant: "drilled",
        title: trip.data?.name ?? AVAILABILITY_PAGE_COPY.pageTitle,
        onBack: () => {
          router.push(`/trips/${tripId}`);
        },
      }}
    >
      <AvailabilityPageView
        trip={trip.data}
        currentUid={user?.uid}
        availability={availability.data ?? []}
        members={members.data ?? []}
        currentUserTrips={currentUserTrips}
        currentUserRanges={ranges.data ?? []}
        isLoading={isLoading}
        isError={isError}
        saveStatus={saveStatus}
        onSaveMyDates={(availableDates) => {
          saveMyDates.mutate(availableDates);
        }}
      />
    </AppShell>
  );
}
