import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { TimeOfDaySlot } from "@/lib/types/activity";
import {
  type ActivityProposal,
  ActivityProposalCardView,
} from "./ActivityProposalCardView";

const PROPOSAL: ActivityProposal = {
  proposalId: "p-1",
  name: "Space Needle at sunset",
  proposerName: "Sam",
  counts: { yes: 3, maybe: 1, no: 0 },
  userVote: undefined,
  pin: { pinned: false },
};

const meta: Meta<typeof ActivityProposalCardView> = {
  component: ActivityProposalCardView,
  args: {
    proposal: PROPOSAL,
    isPlanner: false,
    onVote: fn(),
  },
  decorators: [
    (StoryComponent) => (
      <ul className="w-96">
        <StoryComponent />
      </ul>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof ActivityProposalCardView>;

export const Guest: Story = {};

export const GuestSeesSlotPin: Story = {
  args: {
    proposal: {
      ...PROPOSAL,
      pin: { pinned: true, slot: TimeOfDaySlot.Evening },
    },
  },
};

export const PlannerWithPinMenu: Story = {
  args: {
    isPlanner: true,
    onPinChange: fn(),
    proposal: {
      ...PROPOSAL,
      pin: { pinned: true },
      voterNames: { yes: ["Alex", "Jordan", "Sam"], maybe: ["Morgan"], no: [] },
    },
  },
};

export const PinFailed: Story = {
  args: {
    isPlanner: true,
    onPinChange: fn(),
    pinFailed: true,
  },
};
