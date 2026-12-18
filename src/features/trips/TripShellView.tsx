"use client";

import { AppShell, NotificationBell } from "@/features/nav";
import { formatDateRange } from "@/lib/trips/format";
import type { Trip } from "@/lib/types/trip";
import { TRIP_SHELL_COPY } from "./TripShellView.copy";

/** Where a trip page's back arrow goes: the page one level up in the app. */
export interface TripShellParent {
  href: string;
  label: string;
}

export interface TripShellViewProps {
  children: React.ReactNode;
  onOpenNotifications: () => void;
  /** The subpage's name, e.g. "Lodging". Omit on the trip's main page. */
  pageTitle?: string;
  /** Defaults to the trip's main page. */
  parent?: TripShellParent;
  trip: Trip | undefined;
  tripId: string;
  unreadCount: number;
}

/**
 * The one header every trip page shares: a back arrow up one level, the trip's
 * name, a subtitle with the page's name and the trip's dates, and the
 * notification bell.
 */
export function TripShellView({
  children,
  onOpenNotifications,
  pageTitle,
  parent,
  trip,
  tripId,
  unreadCount,
}: TripShellViewProps) {
  const dates =
    trip !== undefined
      ? formatDateRange(trip.startDate, trip.endDate)
      : undefined;
  const subtitle =
    dates !== undefined && pageTitle !== undefined
      ? TRIP_SHELL_COPY.subtitle(pageTitle, dates)
      : (dates ?? pageTitle);
  const back = parent ?? {
    href: `/trips/${tripId}`,
    label: trip?.name ?? TRIP_SHELL_COPY.tripFallbackLabel,
  };

  return (
    <AppShell
      header={{
        variant: "drilled",
        title: trip?.name ?? "",
        subtitle,
        backHref: back.href,
        backLabel: back.label,
        rightSlot: (
          <NotificationBell
            unreadCount={unreadCount}
            onClick={onOpenNotifications}
          />
        ),
      }}
    >
      {children}
    </AppShell>
  );
}
