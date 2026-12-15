import { describe, expect, it } from "vitest";
import { InterestVote } from "@/lib/types/interest-vote";
import {
  PollBallotType,
  PollStatus,
  type PollWithTally,
} from "@/lib/types/poll";
import { activityPollId, findActivityPollOption } from "./activity-poll";

function makePoll(): PollWithTally {
  return {
    pollId: "activities-stop-seattle",
    tripId: "trip-1",
    title: "Activities",
    ballotType: PollBallotType.YesMaybeNo,
    status: PollStatus.Open,
    options: [
      { optionId: "opt-plain", label: "No subject" },
      {
        optionId: "opt-kayak",
        label: "Kayak",
        subject: { type: "activity", id: "act-kayak" },
      },
    ],
    createdBy: "uid-alex",
    createdAt: new Date("2026-11-01T00:00:00Z"),
    tally: [
      {
        optionId: "opt-kayak",
        counts: { yes: 2, maybe: 0, no: 1 },
        voters: { yes: ["uid-a", "uid-b"], maybe: [], no: ["uid-c"] },
        score: 4,
      },
    ],
    viewerVotes: { "opt-kayak": InterestVote.Maybe },
  };
}

describe("activityPollId", () => {
  it("derives the poll id from the stop id", () => {
    expect(activityPollId("stop-42")).toBe("activities-stop-42");
  });
});

describe("findActivityPollOption", () => {
  it("finds the option whose subject is the activity", () => {
    expect(findActivityPollOption([makePoll()], "act-kayak")?.optionId).toBe(
      "opt-kayak",
    );
  });

  it("returns the option's tally", () => {
    expect(
      findActivityPollOption([makePoll()], "act-kayak")?.tally?.counts,
    ).toEqual({ yes: 2, maybe: 0, no: 1 });
  });

  it("returns the viewer's vote on the option", () => {
    expect(findActivityPollOption([makePoll()], "act-kayak")?.viewerVote).toBe(
      InterestVote.Maybe,
    );
  });

  it("returns undefined when no poll links the activity", () => {
    expect(findActivityPollOption([makePoll()], "act-other")).toBeUndefined();
  });
});
