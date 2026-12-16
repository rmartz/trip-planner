import { describe, expect, it } from "vitest";
import {
  type Activity,
  TimeOfDaySlot,
  TimeOfDaySlotType,
} from "@/lib/types/activity";
import { InterestVote } from "@/lib/types/interest-vote";
import {
  PollBallotType,
  PollStatus,
  type PollWithTally,
} from "@/lib/types/poll";
import { TripRole } from "@/lib/types/trip";
import { ACTIVITIES_TRIP_PAGE_COPY } from "./ActivitiesTripPageView.copy";
import { buildActivityProposals } from "./build-activity-proposals";

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    activityId: "act-kayak",
    stopId: "stop-seattle",
    tripId: "trip-1",
    name: "Kayak",
    estimatedDurationMinutes: 90,
    proposedBy: "uid-morgan",
    ...overrides,
  };
}

function makePoll(overrides: Partial<PollWithTally> = {}): PollWithTally {
  return {
    pollId: "activities-stop-seattle",
    tripId: "trip-1",
    title: "Activities",
    ballotType: PollBallotType.YesMaybeNo,
    status: PollStatus.Open,
    options: [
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
        voters: {
          yes: ["uid-alex", "uid-morgan"],
          maybe: [],
          no: ["uid-gone"],
        },
        score: 4,
      },
    ],
    viewerVotes: { "opt-kayak": InterestVote.No },
    ...overrides,
  };
}

const MEMBERS = [
  { uid: "uid-alex", displayName: "Alex" },
  { uid: "uid-morgan", displayName: "Morgan" },
];

function build(
  overrides: Partial<Parameters<typeof buildActivityProposals>[0]> = {},
) {
  return buildActivityProposals({
    activities: [makeActivity()],
    polls: [makePoll()],
    members: MEMBERS,
    viewerUid: "uid-jordan",
    role: TripRole.Guest,
    ...overrides,
  });
}

describe("buildActivityProposals", () => {
  it("uses the tally counts", () => {
    expect(build()[0]?.counts).toEqual({ yes: 2, maybe: 0, no: 1 });
  });

  it("uses the viewer's vote", () => {
    expect(build()[0]?.userVote).toBe(InterestVote.No);
  });

  it("zeroes counts for an activity no poll links", () => {
    expect(build({ polls: [] })[0]?.counts).toEqual({
      yes: 0,
      maybe: 0,
      no: 0,
    });
  });

  it("marks voting unavailable for an activity no poll links", () => {
    expect(build({ polls: [] })[0]?.voteUnavailable).toBe(true);
  });

  it("names the proposer", () => {
    expect(build()[0]?.proposerName).toBe("Morgan");
  });

  it("falls back for a proposer who is not a member", () => {
    expect(
      build({ activities: [makeActivity({ proposedBy: "uid-gone" })] })[0]
        ?.proposerName,
    ).toBe(ACTIVITIES_TRIP_PAGE_COPY.unknownMemberName);
  });

  it("gives planners voter names, with a fallback for unknown uids", () => {
    expect(build({ role: TripRole.Planner })[0]?.voterNames).toEqual({
      yes: ["Alex", "Morgan"],
      maybe: [],
      no: [ACTIVITIES_TRIP_PAGE_COPY.unknownMemberName],
    });
  });

  it("gives guests no voter names", () => {
    expect(build()[0]?.voterNames).toBeUndefined();
  });

  it("lets the proposer edit", () => {
    expect(build({ viewerUid: "uid-morgan" })[0]?.canEdit).toBe(true);
  });

  it("lets a planner edit someone else's proposal", () => {
    expect(build({ role: TripRole.Planner })[0]?.canEdit).toBe(true);
  });

  it("does not let another guest edit", () => {
    expect(build()[0]?.canEdit).toBe(false);
  });

  it("joins the time-of-day slots into a hint", () => {
    const activity = makeActivity({
      timeOfDaySlot: {
        type: TimeOfDaySlotType.PreferredIn,
        slots: [TimeOfDaySlot.EarlyMorning, TimeOfDaySlot.Evening],
      },
    });
    expect(build({ activities: [activity] })[0]?.timeHint).toBe(
      "Early Morning, Evening",
    );
  });

  it("marks an unpinned activity unpinned", () => {
    expect(build()[0]?.pin).toEqual({ pinned: false });
  });

  it("carries a pin without a slot", () => {
    expect(
      build({ activities: [makeActivity({ pinned: true })] })[0]?.pin,
    ).toEqual({ pinned: true });
  });

  it("carries a pin's slot", () => {
    const activity = makeActivity({
      pinned: true,
      pinnedSlot: TimeOfDaySlot.Afternoon,
    });
    expect(build({ activities: [activity] })[0]?.pin).toEqual({
      pinned: true,
      slot: TimeOfDaySlot.Afternoon,
    });
  });
});
