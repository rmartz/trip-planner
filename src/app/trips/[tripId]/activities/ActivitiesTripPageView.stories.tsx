import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { TimeOfDaySlot } from "@/lib/types/activity";
import { InterestVote } from "@/lib/types/interest-vote";
import { TripRole } from "@/lib/types/trip";
import {
  ActivitiesTripPageView,
  type ActivityProposal,
} from "./ActivitiesTripPageView";

function makeProposal(
  overrides: Partial<ActivityProposal> = {},
): ActivityProposal {
  return {
    proposalId: "prop-1",
    name: "Hiking the Ridge Trail",
    description: "Bring water and sunscreen.",
    proposerName: "Alice",
    counts: { yes: 2, maybe: 1, no: 0 },
    timeHint: "Saturday morning",
    userVote: undefined,
    voterNames: { yes: [], maybe: [], no: [] },
    pin: { pinned: false },
    ...overrides,
  };
}

const meta: Meta<typeof ActivitiesTripPageView> = {
  component: ActivitiesTripPageView,
  args: {
    proposals: [
      makeProposal({
        proposalId: "p-1",
        name: "Hiking the Ridge Trail",
        voterNames: {
          yes: ["Marco", "Jess", "Tara", "Bob"],
          maybe: ["Kev"],
          no: [],
        },
      }),
      makeProposal({
        proposalId: "p-2",
        name: "Kayaking on the River",
        description: "Bring sunscreen and water shoes.",
        proposerName: "Bob",
        counts: { yes: 3, maybe: 0, no: 1 },
        timeHint: "Sunday afternoon",
        userVote: InterestVote.Yes,
        voterNames: { yes: ["Alice", "Casey", "Dana"], maybe: [], no: ["Pat"] },
      }),
      makeProposal({
        proposalId: "p-3",
        name: "Cooking class",
        description: undefined,
        proposerName: "Casey",
        counts: { yes: 1, maybe: 2, no: 0 },
        timeHint: undefined,
        voterNames: { yes: ["Alice"], maybe: ["Marco", "Jess"], no: [] },
      }),
    ],
    isLoading: false,
    isError: false,
    onVote: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof ActivitiesTripPageView>;

export const GuestLoaded: Story = {
  args: {
    role: TripRole.Guest,
  },
};

export const PlannerLoaded: Story = {
  args: {
    role: TripRole.Planner,
  },
};

export const PlannerVoterNamesAbsent: Story = {
  args: {
    role: TripRole.Planner,
    proposals: [
      makeProposal({
        proposalId: "p-1",
        name: "Hiking the Ridge Trail",
        voterNames: undefined,
      }),
    ],
  },
};

export const Loading: Story = {
  args: {
    proposals: [],
    isLoading: true,
    isError: false,
  },
};

export const Error: Story = {
  args: {
    proposals: [],
    isLoading: false,
    isError: true,
  },
};

export const Empty: Story = {
  args: {
    proposals: [],
    isLoading: false,
    isError: false,
  },
};

/** Planner with propose and edit actions, as mounted on the trip page. */
export const PlannerWithActions: Story = {
  args: {
    role: TripRole.Planner,
    onPropose: fn(),
    onEdit: fn(),
    proposals: [
      makeProposal({
        proposalId: "p-1",
        canEdit: true,
        voterNames: { yes: ["Marco"], maybe: [], no: ["Pat"] },
      }),
      makeProposal({
        proposalId: "p-2",
        name: "Ferry ride",
        canEdit: true,
        counts: { yes: 0, maybe: 0, no: 0 },
        voterNames: { yes: [], maybe: [], no: [] },
      }),
    ],
  },
};

/** Guest who can edit only the proposal they made. */
export const GuestWithActions: Story = {
  args: {
    role: TripRole.Guest,
    onPropose: fn(),
    onEdit: fn(),
    proposals: [
      makeProposal({
        proposalId: "p-1",
        canEdit: true,
        userVote: InterestVote.Maybe,
      }),
      makeProposal({
        proposalId: "p-2",
        name: "Ferry ride",
        proposerName: "Bob",
      }),
    ],
  },
};

/** The failed vote's own card carries the error. */
export const VoteFailed: Story = {
  args: {
    role: TripRole.Guest,
    failedVoteIds: ["p-2"],
  },
};

export const JustProposed: Story = {
  args: {
    role: TripRole.Guest,
    onPropose: fn(),
    proposedName: "Cooking class",
  },
};

/** An unbroken name wraps instead of pushing Edit off a phone screen. */
export const LongUnbrokenName: Story = {
  args: {
    role: TripRole.Planner,
    onEdit: fn(),
    proposals: [
      makeProposal({
        proposalId: "p-1",
        name: "Supercalifragilistic".repeat(6),
        canEdit: true,
      }),
    ],
  },
  decorators: [
    (StoryComponent) => (
      <div className="w-80">
        <StoryComponent />
      </div>
    ),
  ],
};

export const VoteUnavailable: Story = {
  args: {
    role: TripRole.Guest,
    proposals: [makeProposal({ proposalId: "p-1", voteUnavailable: true })],
  },
};

export const EmptyWithPropose: Story = {
  args: {
    proposals: [],
    onPropose: fn(),
  },
};

/** Planner with the pin menu; one activity pinned, one pinned to a slot. */
export const PlannerPins: Story = {
  args: {
    role: TripRole.Planner,
    onPinChange: fn(),
    proposals: [
      makeProposal({ proposalId: "p-1", pin: { pinned: true } }),
      makeProposal({
        proposalId: "p-2",
        name: "Space Needle at sunset",
        pin: { pinned: true, slot: TimeOfDaySlot.Evening },
      }),
      makeProposal({ proposalId: "p-3", name: "Cooking class" }),
    ],
  },
};

/** Guests see pin tags but no pin menu. */
export const GuestSeesPins: Story = {
  args: {
    ...PlannerPins.args,
    role: TripRole.Guest,
  },
};

export const PinSavingAndFailed: Story = {
  args: {
    ...PlannerPins.args,
    pendingPinIds: ["p-1"],
    failedPinIds: ["p-3"],
  },
};
