import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import type { Trip } from "@/lib/types/trip";
import { TripShellView } from "./TripShellView";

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

const meta: Meta<typeof TripShellView> = {
  component: TripShellView,
  // The drilled header reads the App Router (AppHeader calls useRouter).
  parameters: { nextjs: { appDirectory: true } },
  args: {
    trip: makeTrip(),
    tripId: "trip-1",
    section: "",
    trips: [makeTrip(), makeTrip({ tripId: "trip-2", name: "Lisbon weekend" })],
    unreadCount: 0,
    onOpenNotifications: fn(),
    children: <p className="p-4 text-sm">Page content</p>,
  },
};

export default meta;

type Story = StoryObj<typeof TripShellView>;

export const TripMainPage: Story = {};

export const Subpage: Story = {
  args: { pageTitle: "Lodging" },
};

export const LongTripName: Story = {
  args: {
    pageTitle: "Transportation",
    trip: makeTrip({ name: "Pacific Northwest family reunion road trip" }),
  },
};

export const NestedSubpage: Story = {
  args: {
    pageTitle: "New expense",
    parent: { href: "/trips/trip-1/expenses", label: "Expenses" },
  },
};

export const UnreadNotifications: Story = {
  args: { pageTitle: "Lodging", unreadCount: 3 },
};

export const Loading: Story = {
  args: { pageTitle: "Lodging", trip: undefined },
};
