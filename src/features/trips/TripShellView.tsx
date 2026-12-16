"use client";

import { AppShell } from "@/features/nav";
import { formatDateRange } from "@/lib/trips/format";
import type { Trip } from "@/lib/types/trip";
import { TRIP_SHELL_COPY } from "./TripShellView.copy";

export interface TripShellViewProps {
  children: React.ReactNode;
  onBack: () => void;
  /** The subpage's name, e.g. "Lodging". Omit on the trip's main page. */
  pageTitle?: string;
  trip: Trip | undefined;
}

/**
 * The one header every trip page shares: back arrow, the trip's name, and a
 * subtitle with the page's name and the trip's dates.
 */
export function TripShellView({
  children,
  onBack,
  pageTitle,
  trip,
}: TripShellViewProps) {
  const dates =
    trip !== undefined
      ? formatDateRange(trip.startDate, trip.endDate)
      : undefined;
  const subtitle =
    dates !== undefined && pageTitle !== undefined
      ? TRIP_SHELL_COPY.subtitle(pageTitle, dates)
      : dates;

  return (
    <AppShell
      header={{
        variant: "drilled",
        title: trip?.name ?? pageTitle ?? "",
        subtitle,
        onBack,
      }}
    >
      {children}
    </AppShell>
  );
}
