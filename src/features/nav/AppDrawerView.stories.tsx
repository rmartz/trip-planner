import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { AppDrawerView } from "./AppDrawerView";

const meta: Meta<typeof AppDrawerView> = {
  component: AppDrawerView,
};

export default meta;

type Story = StoryObj<typeof AppDrawerView>;

export const UserScopeEmpty: Story = {
  args: {
    scope: "user",
    userEmail: "traveler@example.com",
    upcomingTrips: [],
    onSignOut: fn(),
  },
};

export const UserScopeSigningOut: Story = {
  args: {
    scope: "user",
    userEmail: "traveler@example.com",
    upcomingTrips: [],
    isSigningOut: true,
    onSignOut: fn(),
  },
};

export const UserScopeSignOutFailed: Story = {
  args: {
    scope: "user",
    userEmail: "traveler@example.com",
    upcomingTrips: [],
    signOutFailed: true,
    onSignOut: fn(),
  },
};

export const UserScopeWithUpcomingTrips: Story = {
  args: {
    scope: "user",
    userEmail: "traveler@example.com",
    upcomingTrips: [
      {
        tripId: "trip-1",
        name: "Paris Summer 2025",
        startDate: new Date("2025-06-01"),
        endDate: new Date("2025-06-14"),
        createdAt: new Date("2025-01-01"),
        createdBy: "uid-1",
        memberUids: ["uid-1"],
        inviteToken: "tok-1",
      },
      {
        tripId: "trip-2",
        name: "Tokyo Autumn 2025",
        startDate: new Date("2025-10-10"),
        endDate: new Date("2025-10-24"),
        createdAt: new Date("2025-02-01"),
        createdBy: "uid-1",
        memberUids: ["uid-1", "uid-2"],
        inviteToken: "tok-1",
      },
    ],
    onSignOut: fn(),
  },
};

export const TripScopeNoOtherTrips: Story = {
  args: {
    scope: "trip",
    userEmail: "traveler@example.com",
    activeTrip: {
      tripId: "trip-1",
      name: "Paris Summer 2025",
      startDate: new Date("2025-06-01"),
      endDate: new Date("2025-06-14"),
      createdAt: new Date("2025-01-01"),
      createdBy: "uid-1",
      memberUids: ["uid-1"],
      inviteToken: "tok-1",
    },
    otherTrips: [],
    onSignOut: fn(),
  },
};

export const TripScopeCoordinationPhase: Story = {
  args: {
    scope: "trip",
    userEmail: "traveler@example.com",
    activeTrip: {
      tripId: "trip-1",
      name: "Alps Adventure 2099",
      startDate: new Date("2099-06-01"),
      endDate: new Date("2099-06-14"),
      createdAt: new Date("2099-01-01"),
      createdBy: "uid-1",
      memberUids: ["uid-1", "uid-2", "uid-3"],
      inviteToken: "tok-1",
    },
    otherTrips: [],
    onSignOut: fn(),
  },
};

export const TripScopeWithOtherTrips: Story = {
  args: {
    scope: "trip",
    userEmail: "traveler@example.com",
    activeTrip: {
      tripId: "trip-1",
      name: "Paris Summer 2025",
      startDate: new Date("2025-06-01"),
      endDate: new Date("2025-06-14"),
      createdAt: new Date("2025-01-01"),
      createdBy: "uid-1",
      memberUids: ["uid-1"],
      inviteToken: "tok-1",
    },
    otherTrips: [
      {
        tripId: "trip-2",
        name: "Tokyo Autumn 2025",
        startDate: new Date("2025-10-10"),
        endDate: new Date("2025-10-24"),
        createdAt: new Date("2025-02-01"),
        createdBy: "uid-1",
        memberUids: ["uid-1", "uid-2"],
        inviteToken: "tok-1",
      },
    ],
    onSignOut: fn(),
  },
};
