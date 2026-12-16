"use client";

import Link from "next/link";
import { AppShell } from "@/features/nav";
import { PhasePill, useTrips } from "@/features/trips";
import type { Trip } from "@/lib/types/trip";
import { getTripPhase } from "@/lib/trips/phase";
import { formatDateRange } from "@/lib/trips/format";
import { TRIPS_PAGE_COPY } from "./copy";

interface TripRowProps {
  trip: Trip;
}

function TripRow({ trip }: TripRowProps) {
  const phase = getTripPhase(trip);
  return (
    <Link
      href={`/trips/${trip.tripId}`}
      data-slot="trip-row"
      className="block rounded-lg border border-zinc-200 p-4 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-medium">{trip.name}</h3>
        <PhasePill phase={phase} />
      </div>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        {formatDateRange(trip.startDate, trip.endDate)}
      </p>
    </Link>
  );
}

interface TripsListProps {
  trips: Trip[];
}

function TripsList({ trips }: TripsListProps) {
  const now = new Date();
  const upcoming = trips.filter((t) => t.endDate >= now);
  const archived = trips.filter((t) => t.endDate < now);

  return (
    <>
      <section className="mb-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            {TRIPS_PAGE_COPY.upcomingHeading}
            {upcoming.length > 0 && (
              <span className="ml-1 text-zinc-400"> · {upcoming.length}</span>
            )}
          </h2>
          <Link
            href="/trips/new"
            className="shrink-0 whitespace-nowrap rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            {TRIPS_PAGE_COPY.newTrip}
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="text-sm text-zinc-400">{TRIPS_PAGE_COPY.emptyText}</p>
        ) : (
          <div className="flex flex-col gap-2">
            {upcoming.map((trip) => (
              <TripRow key={trip.tripId} trip={trip} />
            ))}
          </div>
        )}
      </section>

      {archived.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold text-zinc-500">
            {TRIPS_PAGE_COPY.archivedHeading}
            <span className="ml-1 text-zinc-400"> · {archived.length}</span>
          </h2>
          <div className="flex flex-col gap-2 opacity-50">
            {archived.map((trip) => (
              <TripRow key={trip.tripId} trip={trip} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default function TripsPage() {
  const { data: trips, isLoading, isError } = useTrips();

  return (
    <AppShell header={{ variant: "home", title: TRIPS_PAGE_COPY.pageTitle }}>
      <main className="mx-auto w-full max-w-2xl px-4 py-8">
        {isLoading ? (
          <p className="text-zinc-500">{TRIPS_PAGE_COPY.loadingText}</p>
        ) : isError ? (
          <p className="text-red-500">{TRIPS_PAGE_COPY.errorText}</p>
        ) : (
          <TripsList trips={trips ?? []} />
        )}
      </main>
    </AppShell>
  );
}
