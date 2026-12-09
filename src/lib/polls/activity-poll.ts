import type { PollWithTally, YesMaybeNoOptionTally } from "@/lib/types/poll";

/** Title of every stop's activity poll. */
export const ACTIVITY_POLL_TITLE = "Activities";

/** Each stop's activities share one Yes/Maybe/No poll with a deterministic id. */
export function activityPollId(stopId: string): string {
  return `activities-${stopId}`;
}

export interface ActivityPollOption {
  pollId: string;
  optionId: string;
  tally: YesMaybeNoOptionTally | undefined;
  viewerVote: PollWithTally["viewerVotes"][string] | undefined;
}

/** The poll option that stands for `activityId`, if any poll links it. */
export function findActivityPollOption(
  polls: PollWithTally[],
  activityId: string,
): ActivityPollOption | undefined {
  for (const poll of polls) {
    const option = poll.options.find(
      (candidate) =>
        candidate.subject?.type === "activity" &&
        candidate.subject.id === activityId,
    );
    if (option !== undefined) {
      return {
        pollId: poll.pollId,
        optionId: option.optionId,
        tally: poll.tally.find((entry) => entry.optionId === option.optionId),
        viewerVote: poll.viewerVotes[option.optionId],
      };
    }
  }
  return undefined;
}
