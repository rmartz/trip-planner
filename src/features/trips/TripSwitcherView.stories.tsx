import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { Trip } from "@/lib/types/trip";
import { TripSwitcherView } from "./TripSwitcherView";

function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    tripId: "trip-1",
    name: "Iceland Ring Road",
    startDate: new Date("2026-08-01T00:00:00"),
    endDate: new Date("2026-08-14T00:00:00"),
    createdAt: new Date("2026-01-15T00:00:00"),
    createdBy: "uid-1",
    memberUids: ["uid-1"],
    inviteToken: "tok-1",
    ...overrides,
  };
}

const meta: Meta<typeof TripSwitcherView> = {
  component: TripSwitcherView,
  args: {
    currentTrip: makeTrip(),
    section: "/expenses",
    trips: [
      makeTrip(),
      makeTrip({
        tripId: "trip-2",
        name: "Lisbon weekend",
        startDate: new Date("2026-05-01T00:00:00"),
      }),
      makeTrip({
        tripId: "trip-3",
        name: "Pacific Northwest family reunion road trip",
        startDate: new Date("2027-07-01T00:00:00"),
      }),
    ],
  },
};

export default meta;

type Story = StoryObj<typeof TripSwitcherView>;

export const Default: Story = {};

export const OnlyTrip: Story = {
  args: { trips: [makeTrip()] },
};

export const TripsLoading: Story = {
  args: { trips: [] },
};
