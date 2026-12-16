"use client";

import { usePathname, useRouter } from "next/navigation";
import { useAuthContext } from "@/components/auth/AuthProvider";
import { useUnreadCount } from "@/hooks/use-unread-count";
import { useTrip } from "./use-trip";
import { useTrips } from "./use-trips";
import { type TripShellParent, TripShellView } from "./TripShellView";

export interface TripShellProps {
  children: React.ReactNode;
  /** The subpage's name, e.g. "Lodging". Omit on the trip's main page. */
  pageTitle?: string;
  /** Where the back arrow goes. Defaults to the trip's main page. */
  parent?: TripShellParent;
  tripId: string;
}

/**
 * Wraps a trip page in the shared trip header, loading the trip and the
 * unread notification count itself.
 */
export function TripShell({
  children,
  pageTitle,
  parent,
  tripId,
}: TripShellProps) {
  const router = useRouter();
  const { user } = useAuthContext();
  const unreadCount = useUnreadCount(user?.uid);
  const { data: trip } = useTrip(tripId);
  const { data: trips = [] } = useTrips();
  // The first path segment below the trip, so switching trips keeps the user
  // on the same section (nested routes like a stop's builder are trip-specific).
  const section =
    /^\/[^/]+/.exec(usePathname().slice(`/trips/${tripId}`.length))?.[0] ?? "";
  return (
    <TripShellView
      trip={trip}
      tripId={tripId}
      pageTitle={pageTitle}
      parent={parent}
      section={section}
      trips={trips}
      unreadCount={unreadCount}
      onOpenNotifications={() => {
        router.push("/notifications");
      }}
    >
      {children}
    </TripShellView>
  );
}
