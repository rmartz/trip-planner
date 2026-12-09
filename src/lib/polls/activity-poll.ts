/** Title of every stop's activity poll. */
export const ACTIVITY_POLL_TITLE = "Activities";

/** Each stop's activities share one Yes/Maybe/No poll with a deterministic id. */
export function activityPollId(stopId: string): string {
  return `activities-${stopId}`;
}
