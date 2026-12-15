import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { AvailabilityPageView } from "./AvailabilityPageView";
import type { Trip } from "@/lib/types/trip";
import type { TripAvailability } from "@/lib/types/trip-availability";
import type { UnavailableRange } from "@/lib/types/unavailable-range";

const sampleTrip: Trip = {
  tripId: "trip-1",
  name: "Paris Trip",
  startDate: new Date("2025-06-10T00:00:00"),
  endDate: new Date("2025-06-15T00:00:00"),
  createdAt: new Date("2025-01-01T00:00:00"),
  createdBy: "uid-1",
  memberUids: ["uid-1", "uid-2", "uid-3", "uid-4"],
  inviteToken: "tok-1",
};

const sampleAvailability: TripAvailability[] = [
  {
    uid: "uid-1",
    tripId: "trip-1",
    availableDates: ["2025-06-10", "2025-06-11", "2025-06-12", "2025-06-13"],
  },
  {
    uid: "uid-2",
    tripId: "trip-1",
    availableDates: ["2025-06-11", "2025-06-12", "2025-06-13", "2025-06-14"],
  },
  {
    uid: "uid-3",
    tripId: "trip-1",
    availableDates: ["2025-06-12", "2025-06-13"],
  },
];

const sampleMembers = [
  { uid: "uid-1", displayName: "Alex Rivera" },
  { uid: "uid-2", displayName: "Sam Chen" },
  { uid: "uid-3", displayName: "Jordan Patel" },
  { uid: "uid-4", displayName: "Morgan Lee" },
];

const sampleRange: UnavailableRange = {
  rangeId: "range-1",
  uid: "uid-1",
  startDate: new Date("2025-06-14T00:00:00"),
  endDate: new Date("2025-06-15T00:00:00"),
  note: "doctor",
};

const meta: Meta<typeof AvailabilityPageView> = {
  component: AvailabilityPageView,
  args: {
    trip: sampleTrip,
    currentUid: "uid-1",
    availability: sampleAvailability,
    members: sampleMembers,
    currentUserTrips: [],
    currentUserRanges: [],
    isLoading: false,
    isError: false,
    saveStatus: "idle",
    onSaveMyDates: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof AvailabilityPageView>;

export const Loaded: Story = {};

export const NobodyResponded: Story = {
  args: { availability: [] },
};

export const EveryoneFree: Story = {
  args: {
    availability: sampleMembers.map(({ uid }) => ({
      uid,
      tripId: "trip-1",
      availableDates: ["2025-06-12", "2025-06-13"],
    })),
  },
};

export const Saving: Story = {
  args: { saveStatus: "saving" },
};

export const Saved: Story = {
  args: { saveStatus: "saved" },
};

export const SaveFailed: Story = {
  args: { saveStatus: "error" },
};

export const Loading: Story = {
  args: { isLoading: true },
};

export const Error: Story = {
  args: { isError: true },
};

export const NotFound: Story = {
  args: { trip: undefined },
};

export const WithCurrentUserBlock: Story = {
  args: { currentUserRanges: [sampleRange] },
};
