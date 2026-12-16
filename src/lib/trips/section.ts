/**
 * The section of a trip a path is on: its first segment below
 * `/trips/{tripId}`, e.g. "/expenses" for `/trips/t1/expenses/new`, or "" on
 * the trip's main page. Deeper segments (a stop's schedule builder, a new
 * expense) are specific to one trip, so only the section carries over when
 * switching trips. `pathname` must be a trip path (`/trips/{tripId}/…`).
 */
export function tripSection(pathname: string): string {
  const section = pathname.split("/")[3];
  return section === undefined || section === "" ? "" : `/${section}`;
}
