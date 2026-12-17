import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { LodgingStatus } from "@/lib/types/lodging";
import { LodgingStatusSummaryView } from "./LodgingStatusSummaryView";

const meta: Meta<typeof LodgingStatusSummaryView> = {
  component: LodgingStatusSummaryView,
  args: {
    currentStatus: LodgingStatus.NeedLodging,
    guestNames: [],
    onEdit: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof LodgingStatusSummaryView>;

export const NeedsAPlace: Story = {};

export const HostingWithGuests: Story = {
  args: {
    currentStatus: LodgingStatus.SecuredCapacity,
    guestCount: 3,
    guestNames: ["Jordan", "Taylor"],
    spareBedCount: 1,
  },
};
