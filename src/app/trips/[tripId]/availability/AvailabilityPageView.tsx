"use client";

import {
  AvailabilityResponsesView,
  countAvailableByDate,
  memberAvailability,
  paintAvailableDates,
  ScreenAvailabilityView,
  TripAvailabilityGridView,
  type TripMemberOption,
} from "@/features/trips";
import { toDateKey } from "@/lib/dates";
import type { Trip } from "@/lib/types/trip";
import type { TripAvailability } from "@/lib/types/trip-availability";
import type { UnavailableRange } from "@/lib/types/unavailable-range";
import { AVAILABILITY_PAGE_COPY } from "./AvailabilityPageView.copy";

const COPY = AVAILABILITY_PAGE_COPY;

export type AvailabilitySaveStatus = "error" | "idle" | "saved" | "saving";

const SAVE_STATUS_TEXT: Record<AvailabilitySaveStatus, string> = {
  error: COPY.saveErrorText,
  idle: "",
  saved: COPY.savedText,
  saving: COPY.savingText,
};

/** Returns a Date stripped to midnight local time. */
function toDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Builds the inclusive list of dates between trip.startDate and trip.endDate. */
function buildDates(trip: Trip): Date[] {
  const dates: Date[] = [];
  const cursor = toDay(trip.startDate);
  const end = toDay(trip.endDate);
  while (cursor.getTime() <= end.getTime()) {
    dates.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

interface AvailabilityContentProps {
  trip: Trip;
  currentUid: string;
  availability: TripAvailability[];
  members: TripMemberOption[];
  currentUserTrips: Trip[];
  currentUserRanges: UnavailableRange[];
  saveStatus: AvailabilitySaveStatus;
  onSaveMyDates: (availableDates: string[]) => void;
}

function AvailabilityContent({
  trip,
  currentUid,
  availability,
  members,
  currentUserTrips,
  currentUserRanges,
  saveStatus,
  onSaveMyDates,
}: AvailabilityContentProps) {
  const dates = buildDates(trip);
  const dateKeys = dates.map(toDateKey);
  const responses = memberAvailability(availability, trip.memberUids);
  const countByDate = countAvailableByDate(responses, dateKeys);
  // The input grid shades each date by how many *other* members are free, so
  // the viewer can spot dates that work for everyone else.
  const othersCountByDate = countAvailableByDate(
    responses.filter((entry) => entry.uid !== currentUid),
    dateKeys,
  );
  const memberCount = trip.memberUids.length;
  const myDates = new Set(
    responses.find((entry) => entry.uid === currentUid)?.availableDates,
  );
  const respondedUids = new Set(responses.map((entry) => entry.uid));
  const waitingOnNames = trip.memberUids
    .filter((uid) => !respondedUids.has(uid))
    .map((uid) => members.find((member) => member.uid === uid)?.displayName);

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-sm font-semibold">{COPY.mySectionTitle}</h2>
          <p
            aria-live="polite"
            data-testid="availability-save-status"
            className={
              saveStatus === "error"
                ? "text-xs text-red-500"
                : "text-xs text-zinc-500 dark:text-zinc-400"
            }
          >
            {SAVE_STATUS_TEXT[saveStatus]}
          </p>
        </div>
        <TripAvailabilityGridView
          dates={dates}
          myAvailableDates={myDates}
          otherMemberCountByDate={othersCountByDate}
          otherMemberCount={Math.max(0, memberCount - 1)}
          isLoading={false}
          onToggleDates={(keys) => {
            onSaveMyDates(paintAvailableDates(myDates, keys));
          }}
        />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">{COPY.groupSectionTitle}</h2>
        <AvailabilityResponsesView
          respondedCount={respondedUids.size}
          memberCount={memberCount}
          waitingOnNames={waitingOnNames}
        />
        <ScreenAvailabilityView
          dates={dates}
          memberCount={memberCount}
          freeCountByDate={countByDate}
          currentUserTrips={currentUserTrips}
          currentUserRanges={currentUserRanges}
          isLoading={false}
          isError={false}
        />
      </section>
    </div>
  );
}

export interface AvailabilityPageViewProps {
  trip: Trip | undefined;
  /** The signed-in member's uid; undefined while auth is resolving. */
  currentUid: string | undefined;
  /** Every saved availability doc for the trip. */
  availability: TripAvailability[];
  /** Trip members, used to name who hasn't responded yet. */
  members: TripMemberOption[];
  currentUserTrips: Trip[];
  currentUserRanges: UnavailableRange[];
  isLoading: boolean;
  isError: boolean;
  saveStatus: AvailabilitySaveStatus;
  onSaveMyDates: (availableDates: string[]) => void;
}

export function AvailabilityPageView({
  trip,
  currentUid,
  availability,
  members,
  currentUserTrips,
  currentUserRanges,
  isLoading,
  isError,
  saveStatus,
  onSaveMyDates,
}: AvailabilityPageViewProps) {
  const isReady = !isLoading && !isError;
  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      {isLoading && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {COPY.loadingText}
        </p>
      )}
      {!isLoading && isError && (
        <p className="text-sm text-red-500">{COPY.errorText}</p>
      )}
      {isReady && trip === undefined && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {COPY.notFoundText}
        </p>
      )}
      {isReady && trip !== undefined && currentUid !== undefined && (
        <AvailabilityContent
          trip={trip}
          currentUid={currentUid}
          availability={availability}
          members={members}
          currentUserTrips={currentUserTrips}
          currentUserRanges={currentUserRanges}
          saveStatus={saveStatus}
          onSaveMyDates={onSaveMyDates}
        />
      )}
    </div>
  );
}
