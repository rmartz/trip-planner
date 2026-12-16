import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { TimeOfDaySlot } from "@/lib/types/activity";
import { ActivityPinMenu } from "./ActivityPinMenu";

const meta: Meta<typeof ActivityPinMenu> = {
  component: ActivityPinMenu,
  args: {
    activityName: "Space Needle at sunset",
    pin: { pinned: false },
    onChange: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof ActivityPinMenu>;

export const Unpinned: Story = {};

export const PinnedAnyTime: Story = {
  args: { pin: { pinned: true } },
};

export const PinnedToSlot: Story = {
  args: { pin: { pinned: true, slot: TimeOfDaySlot.Evening } },
};

export const Saving: Story = {
  args: { isSaving: true },
};
