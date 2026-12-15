import type { TripAvailability } from "@/lib/types/trip-availability";

/**
 * Applies a tap or drag to the viewer's available dates with "paint"
 * semantics: the first cell decides the action. Starting on a date that is
 * already marked clears every dragged date; starting on an unmarked date marks
 * every dragged date. Returns the new set as a sorted array.
 */
export function paintAvailableDates(
  current: ReadonlySet<string>,
  keys: readonly string[],
): string[] {
  const first = keys[0];
  if (first === undefined) return [...current].sort();
  const next = new Set(current);
  const isClearing = current.has(first);
  for (const key of keys) {
    if (isClearing) next.delete(key);
    else next.add(key);
  }
  return [...next].sort();
}

/**
 * Returns every date key between `startKey` and `endKey` inclusive, with
 * `startKey` first so that it decides the paint action. Empty when either key
 * is not in `dateKeys`.
 */
export function dateKeyRange(
  dateKeys: readonly string[],
  startKey: string,
  endKey: string,
): string[] {
  const start = dateKeys.indexOf(startKey);
  const end = dateKeys.indexOf(endKey);
  if (start === -1 || end === -1) return [];
  return start <= end
    ? dateKeys.slice(start, end + 1)
    : dateKeys.slice(end, start + 1).reverse();
}

/**
 * Keeps only availability from current trip members. A member who left the
 * trip keeps their availability doc, and it must not count toward the group.
 */
export function memberAvailability(
  availability: readonly TripAvailability[],
  memberUids: readonly string[],
): TripAvailability[] {
  const members = new Set(memberUids);
  return availability.filter((entry) => members.has(entry.uid));
}

/** Counts, for each date key, how many entries list that date as available. */
export function countAvailableByDate(
  availability: readonly TripAvailability[],
  dateKeys: readonly string[],
): Record<string, number> {
  const counts: Record<string, number> = Object.fromEntries(
    dateKeys.map((key) => [key, 0]),
  );
  for (const entry of availability) {
    for (const key of new Set(entry.availableDates)) {
      if (key in counts) counts[key] = (counts[key] ?? 0) + 1;
    }
  }
  return counts;
}
