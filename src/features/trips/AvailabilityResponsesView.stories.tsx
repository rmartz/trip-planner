import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AvailabilityResponsesView } from "./AvailabilityResponsesView";

const meta: Meta<typeof AvailabilityResponsesView> = {
  component: AvailabilityResponsesView,
  args: {
    respondedCount: 3,
    memberCount: 5,
    waitingOnNames: ["Morgan Lee", "Taylor Brooks"],
  },
};

export default meta;

type Story = StoryObj<typeof AvailabilityResponsesView>;

export const SomeOutstanding: Story = {};

export const EveryoneResponded: Story = {
  args: { respondedCount: 5, waitingOnNames: [] },
};

export const NobodyResponded: Story = {
  args: {
    respondedCount: 0,
    waitingOnNames: ["Alex", "Sam", "Jordan", "Morgan", "Taylor"],
  },
};
