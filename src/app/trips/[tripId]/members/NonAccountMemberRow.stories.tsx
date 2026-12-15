import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { TripRole } from "@/lib/types/trip";
import { NonAccountMemberRow } from "./NonAccountMemberRow";

const RANGE = { startDate: "2027-06-10", endDate: "2027-06-15" };

const meta: Meta<typeof NonAccountMemberRow> = {
  component: NonAccountMemberRow,
  args: {
    member: {
      nonAccountMemberId: "nam-riley",
      tripId: "trip-1",
      name: "Riley",
      proxiedBy: "uid-jordan",
      proxiedByName: "Jordan",
      claimToken: "claim-token",
      claimedBy: undefined,
      departureDate: "2027-06-13",
    },
    currentUserRole: TripRole.Guest,
    stayRange: RANGE,
    onSaveStay: fn(() => Promise.resolve()),
  },
};

export default meta;

type Story = StoryObj<typeof NonAccountMemberRow>;

export const GuestView: Story = {};

export const PlannerView: Story = {
  args: { currentUserRole: TripRole.Planner },
};

export const StayRangeLoading: Story = {
  args: { stayRange: undefined },
};
