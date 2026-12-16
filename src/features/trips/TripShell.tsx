"use client";

import { useTrip } from "./use-trip";
import { TripShellView } from "./TripShellView";

export interface TripShellProps {
  children: React.ReactNode;
  onBack: () => void;
  /** The subpage's name, e.g. "Lodging". Omit on the trip's main page. */
  pageTitle?: string;
  tripId: string;
}

/** Wraps a trip page in the shared trip header, loading the trip itself. */
export function TripShell({
  children,
  onBack,
  pageTitle,
  tripId,
}: TripShellProps) {
  const { data: trip } = useTrip(tripId);
  return (
    <TripShellView trip={trip} pageTitle={pageTitle} onBack={onBack}>
      {children}
    </TripShellView>
  );
}
