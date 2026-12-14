import { describe, expect, it } from "vitest";
import { InterestVote } from "@/lib/types/interest-vote";
import {
  PollBallotType,
  PollStatus,
  type PollWithTally,
} from "@/lib/types/poll";
import { applyViewerVote } from "./use-polls";

function makePoll(overrides: Partial<PollWithTally> = {}): PollWithTally {
  return {
    pollId: "poll-1",
    tripId: "trip-1",
    title: "Activities",
    ballotType: PollBallotType.YesMaybeNo,
    status: PollStatus.Open,
    options: [{ optionId: "opt-1", label: "Kayak" }],
    createdBy: "uid-alex",
    createdAt: new Date("2026-11-01T00:00:00Z"),
    tally: [
      {
        optionId: "opt-1",
        counts: { yes: 3, maybe: 1, no: 2 },
        voters: { yes: [], maybe: [], no: [] },
        score: 7,
      },
    ],
    viewerVotes: {},
    ...overrides,
  };
}

describe("applyViewerVote", () => {
  it("records the viewer's vote", () => {
    const [poll] = applyViewerVote([makePoll()], {
      pollId: "poll-1",
      optionId: "opt-1",
      vote: InterestVote.Maybe,
    });
    expect(poll?.viewerVotes).toEqual({ "opt-1": InterestVote.Maybe });
  });

  it("adds a first vote to its count", () => {
    const [poll] = applyViewerVote([makePoll()], {
      pollId: "poll-1",
      optionId: "opt-1",
      vote: InterestVote.Yes,
    });
    expect(poll?.tally[0]?.counts).toEqual({ yes: 4, maybe: 1, no: 2 });
  });

  it("moves a changed vote between counts", () => {
    const [poll] = applyViewerVote(
      [makePoll({ viewerVotes: { "opt-1": InterestVote.No } })],
      { pollId: "poll-1", optionId: "opt-1", vote: InterestVote.Yes },
    );
    expect(poll?.tally[0]?.counts).toEqual({ yes: 4, maybe: 1, no: 1 });
  });

  it("leaves counts alone when the vote is unchanged", () => {
    const [poll] = applyViewerVote(
      [makePoll({ viewerVotes: { "opt-1": InterestVote.No } })],
      { pollId: "poll-1", optionId: "opt-1", vote: InterestVote.No },
    );
    expect(poll?.tally[0]?.counts).toEqual({ yes: 3, maybe: 1, no: 2 });
  });

  it("removes the vote from the viewer's votes when undefined", () => {
    const [poll] = applyViewerVote(
      [makePoll({ viewerVotes: { "opt-1": InterestVote.No } })],
      { pollId: "poll-1", optionId: "opt-1", vote: undefined },
    );
    expect(poll?.viewerVotes).toEqual({});
  });

  it("removes the vote from its count when undefined", () => {
    const [poll] = applyViewerVote(
      [makePoll({ viewerVotes: { "opt-1": InterestVote.No } })],
      { pollId: "poll-1", optionId: "opt-1", vote: undefined },
    );
    expect(poll?.tally[0]?.counts).toEqual({ yes: 3, maybe: 1, no: 1 });
  });

  it("leaves other polls untouched", () => {
    const other = makePoll({ pollId: "poll-2" });
    const [, result] = applyViewerVote([makePoll(), other], {
      pollId: "poll-1",
      optionId: "opt-1",
      vote: InterestVote.Yes,
    });
    expect(result).toBe(other);
  });
});
