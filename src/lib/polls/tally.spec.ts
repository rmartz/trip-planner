import { describe, expect, it } from "vitest";
import { InterestVote } from "@/lib/types/interest-vote";
import type { PollOption, YesMaybeNoBallot } from "@/lib/types/poll";
import { tallyYesMaybeNo } from "./tally";

function makePollOption(optionId: string): PollOption {
  return { optionId, label: `Label for ${optionId}` };
}

function makeBallot(
  uid: string,
  votes: Record<string, InterestVote>,
): YesMaybeNoBallot {
  return { uid, votes };
}

describe("tallyYesMaybeNo", () => {
  it("returns no tallies for a poll with no options", () => {
    const ballots = [makeBallot("uid-a", { "opt-x": InterestVote.Yes })];

    expect(tallyYesMaybeNo([], ballots)).toEqual([]);
  });

  it("returns zeroed tallies in option order when nobody has voted", () => {
    const options = [makePollOption("opt-b"), makePollOption("opt-a")];

    expect(tallyYesMaybeNo(options, [])).toEqual([
      {
        optionId: "opt-b",
        counts: { yes: 0, maybe: 0, no: 0 },
        voters: { yes: [], maybe: [], no: [] },
        score: 0,
      },
      {
        optionId: "opt-a",
        counts: { yes: 0, maybe: 0, no: 0 },
        voters: { yes: [], maybe: [], no: [] },
        score: 0,
      },
    ]);
  });

  it("counts each answer per option", () => {
    const ballots = [
      makeBallot("uid-a", { "opt-1": InterestVote.Yes }),
      makeBallot("uid-b", { "opt-1": InterestVote.Maybe }),
      makeBallot("uid-c", { "opt-1": InterestVote.No }),
      makeBallot("uid-d", { "opt-1": InterestVote.Yes }),
    ];

    const [tally] = tallyYesMaybeNo([makePollOption("opt-1")], ballots);

    expect(tally?.counts).toEqual({ yes: 2, maybe: 1, no: 1 });
  });

  it("lists voter uids per answer in sorted order", () => {
    const ballots = [
      makeBallot("uid-zed", { "opt-1": InterestVote.Yes }),
      makeBallot("uid-amy", { "opt-1": InterestVote.Yes }),
      makeBallot("uid-max", { "opt-1": InterestVote.Maybe }),
      makeBallot("uid-bob", { "opt-1": InterestVote.Maybe }),
      makeBallot("uid-kim", { "opt-1": InterestVote.No }),
      makeBallot("uid-eve", { "opt-1": InterestVote.No }),
    ];

    const [tally] = tallyYesMaybeNo([makePollOption("opt-1")], ballots);

    expect(tally?.voters).toEqual({
      yes: ["uid-amy", "uid-zed"],
      maybe: ["uid-bob", "uid-max"],
      no: ["uid-eve", "uid-kim"],
    });
  });

  it("scores Yes as 2, Maybe as 1 and No as 0", () => {
    const ballots = [
      makeBallot("uid-a", { "opt-1": InterestVote.Yes }),
      makeBallot("uid-b", { "opt-1": InterestVote.Yes }),
      makeBallot("uid-c", { "opt-1": InterestVote.Yes }),
      makeBallot("uid-d", { "opt-1": InterestVote.Maybe }),
      makeBallot("uid-e", { "opt-1": InterestVote.No }),
      makeBallot("uid-f", { "opt-1": InterestVote.No }),
    ];

    const [tally] = tallyYesMaybeNo([makePollOption("opt-1")], ballots);

    expect(tally?.score).toBe(7);
  });

  it("keeps each option's votes separate", () => {
    const ballots = [
      makeBallot("uid-a", {
        "opt-1": InterestVote.Yes,
        "opt-2": InterestVote.No,
      }),
    ];

    const tallies = tallyYesMaybeNo(
      [makePollOption("opt-1"), makePollOption("opt-2")],
      ballots,
    );

    expect(tallies.map(({ counts }) => counts)).toEqual([
      { yes: 1, maybe: 0, no: 0 },
      { yes: 0, maybe: 0, no: 1 },
    ]);
  });

  it("ignores votes for options no longer on the poll", () => {
    const ballots = [
      makeBallot("uid-a", {
        "opt-removed": InterestVote.Yes,
        "opt-1": InterestVote.Maybe,
      }),
    ];

    const tallies = tallyYesMaybeNo([makePollOption("opt-1")], ballots);

    expect(tallies.map(({ optionId }) => optionId)).toEqual(["opt-1"]);
  });

  it("does not count a ballot that skipped the option", () => {
    const ballots = [
      makeBallot("uid-a", { "opt-2": InterestVote.Yes }),
      makeBallot("uid-b", { "opt-1": InterestVote.Maybe }),
    ];

    const [tally] = tallyYesMaybeNo([makePollOption("opt-1")], ballots);

    expect(tally?.voters).toEqual({ yes: [], maybe: ["uid-b"], no: [] });
  });
});
