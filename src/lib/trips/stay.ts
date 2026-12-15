/**
 * Per-member arrival and departure dates for a single-destination trip.
 *
 * Dates are calendar-day keys ("YYYY-MM-DD", see `toDateKey`). A member with no
 * dates attends the whole trip; a member with only one date attends from or
 * until the trip's boundary on the other side.
 */
export interface MemberStay {
  arrivalDate?: string;
  departureDate?: string;
}

/** The trip's first and last day as date keys. */
export interface TripDayRange {
  startDate: string;
  endDate: string;
}

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** A "YYYY-MM-DD" key for a real calendar day (not, say, Feb 31). */
export function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_KEY_PATTERN.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1));
  return date.toISOString().slice(0, 10) === value;
}

function dateKeyToUtcDays(key: string): number {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1) / MS_PER_DAY;
}

/** The stay with absent dates filled in from the trip's range. */
export function resolveStay(
  stay: MemberStay,
  range: TripDayRange,
): Required<MemberStay> {
  return {
    arrivalDate: stay.arrivalDate ?? range.startDate,
    departureDate: stay.departureDate ?? range.endDate,
  };
}

/**
 * Nights the member spends at the destination: the days between arrival and
 * departure, clamped to the trip. A same-day visit is 0 nights, so a usage
 * share split (#682) must handle every member weighing 0.
 */
export function countStayNights(stay: MemberStay, range: TripDayRange): number {
  const { arrivalDate, departureDate } = resolveStay(stay, range);
  // Clamp to the trip so dates stored before the trip shrank never count
  // nights outside it.
  const start = Math.max(
    dateKeyToUtcDays(arrivalDate),
    dateKeyToUtcDays(range.startDate),
  );
  const end = Math.min(
    dateKeyToUtcDays(departureDate),
    dateKeyToUtcDays(range.endDate),
  );
  return Math.max(0, end - start);
}

export type StayValidationError =
  "invalid_date" | "outside_trip" | "departure_before_arrival";

/** Why the stay is invalid for the trip, or `undefined` when it is valid. */
export function validateStay(
  stay: MemberStay,
  range: TripDayRange,
): StayValidationError | undefined {
  const dates = [stay.arrivalDate, stay.departureDate].filter(
    (date) => date !== undefined,
  );
  if (!dates.every(isDateKey)) return "invalid_date";
  if (dates.some((date) => date < range.startDate || date > range.endDate)) {
    return "outside_trip";
  }
  const { arrivalDate, departureDate } = resolveStay(stay, range);
  return departureDate < arrivalDate ? "departure_before_arrival" : undefined;
}
