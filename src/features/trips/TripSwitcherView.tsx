"use client";

import Link from "next/link";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Trip } from "@/lib/types/trip";
import { TRIP_SWITCHER_COPY } from "./TripSwitcherView.copy";

// The app has no shadcn theme tokens yet (#696), so colors are explicit.
const ITEM_CLASS = "py-2 focus:bg-zinc-100 dark:focus:bg-zinc-800";

export interface TripSwitcherViewProps {
  currentTrip: Trip;
  /**
   * The current page's path below the trip, e.g. "/expenses", or "" on the
   * trip's main page. Picking another trip keeps the user on this section.
   */
  section: string;
  /** The user's trips. The current trip is listed even before these load. */
  trips: Trip[];
}

/** The trip's name in the header, opening a menu to switch to another trip. */
export function TripSwitcherView({
  currentTrip,
  section,
  trips,
}: TripSwitcherViewProps) {
  // Newest first, so current and upcoming trips sit above long-past ones.
  const sortedTrips = (
    trips.some((trip) => trip.tripId === currentTrip.tripId)
      ? [...trips]
      : [currentTrip, ...trips]
  ).sort((a, b) => b.startDate.getTime() - a.startDate.getTime());

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={TRIP_SWITCHER_COPY.triggerLabel(currentTrip.name)}
        className="flex max-w-full items-center gap-1 rounded-md px-1 text-sm font-semibold leading-tight outline-none hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-400 aria-expanded:bg-zinc-100 dark:hover:bg-zinc-800 dark:aria-expanded:bg-zinc-800"
      >
        <span className="truncate">{currentTrip.name}</span>
        <ChevronDownIcon aria-hidden className="size-3.5 shrink-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="center"
        className="w-64 border border-zinc-200 bg-white text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            {TRIP_SWITCHER_COPY.tripsHeading}
          </DropdownMenuLabel>
          {sortedTrips.map((trip) => (
            <DropdownMenuItem
              key={trip.tripId}
              className={ITEM_CLASS}
              render={<Link href={`/trips/${trip.tripId}${section}`} />}
              aria-current={
                trip.tripId === currentTrip.tripId ? "page" : undefined
              }
            >
              <span className="truncate">{trip.name}</span>
              {trip.tripId === currentTrip.tripId && (
                <CheckIcon aria-hidden className="ml-auto" />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className={ITEM_CLASS}
          render={<Link href="/trips" />}
        >
          {TRIP_SWITCHER_COPY.allTrips}
        </DropdownMenuItem>
        <DropdownMenuItem
          className={ITEM_CLASS}
          render={<Link href="/trips/new" />}
        >
          {TRIP_SWITCHER_COPY.newTrip}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
