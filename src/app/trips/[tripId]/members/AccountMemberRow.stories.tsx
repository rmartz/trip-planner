import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { TripRole } from "@/lib/types/trip";
import { AccountMemberRow } from "./AccountMemberRow";

const RANGE = { startDate: "2027-06-10", endDate: "2027-06-15" };

const meta: Meta<typeof AccountMemberRow> = {
  component: AccountMemberRow,
  args: {
    member: {
      uid: "uid-jordan",
      tripId: "trip-1",
      role: TripRole.Guest,
      joinedAt: new Date("2027-01-01"),
      memberUids: [],
      displayName: "Jordan",
      arrivalDate: "2027-06-11",
    },
    currentUserRole: TripRole.Guest,
    stayRange: RANGE,
    onPromote: fn(),
    onRemove: fn(),
    onSaveStay: fn(() => Promise.resolve()),
  },
};

export default meta;

type Story = StoryObj<typeof AccountMemberRow>;

export const GuestViewingAnotherMember: Story = {};

export const CurrentUser: Story = {
  args: { isCurrentUser: true },
};

export const PlannerViewingGuest: Story = {
  args: { currentUserRole: TripRole.Planner },
};

export const StayRangeLoading: Story = {
  args: { stayRange: undefined },
};
