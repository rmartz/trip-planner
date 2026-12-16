import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { TransportationStatus } from "@/lib/types/transportation";
import { TransportPageView } from "./TransportPageView";

const meta: Meta<typeof TransportPageView> = {
  component: TransportPageView,
  args: {
    directions: [{ direction: "there" }, { direction: "home" }],
    guestDirections: [
      {
        direction: "there",
        offers: [
          {
            driverName: "Marco",
            driverUid: "driver-1",
            routeName: "Coast road",
            seatsLeft: 2,
            status: "pending",
          },
        ],
      },
      { direction: "home", offers: [] },
    ],
    onRespondToSeat: fn(),
    onSaveOwnStatus: fn(() => Promise.resolve()),
    onToggleMemberSortedOwn: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof TransportPageView>;

export const GuestWithOffer: Story = {};

export const GuestRiding: Story = {
  args: {
    directions: [
      {
        direction: "there",
        entry: {
          direction: "there",
          entryId: "e-1",
          ridingWithUid: "driver-1",
          routeName: "",
          status: TransportationStatus.RidingWith,
          uid: "me",
        },
        ridingWithName: "Marco",
      },
      { direction: "home" },
    ],
    guestDirections: [
      {
        direction: "there",
        offers: [
          {
            driverName: "Marco",
            driverUid: "driver-1",
            routeName: "Coast road",
            seatsLeft: 1,
            status: "riding",
          },
        ],
      },
      { direction: "home", offers: [] },
    ],
  },
};

export const Planner: Story = {
  args: {
    guestDirections: [
      { direction: "there", offers: [] },
      { direction: "home", offers: [] },
    ],
    plannerDirections: [
      {
        demand: { driving: 2, haveOwn: 3, needRide: 4, noReply: 1, riding: 0 },
        direction: "there",
        drivers: [
          {
            driverName: "Marco",
            offeredCount: 2,
            routeName: "Coast road",
            seatCount: 4,
            seatsLeft: 1,
            uid: "driver-1",
          },
        ],
        gapCount: 3,
        nonAccountMembers: [
          { memberId: "nam-riley", name: "Riley", sortedOwnTransport: false },
        ],
      },
      {
        demand: { driving: 2, haveOwn: 3, needRide: 2, noReply: 1, riding: 0 },
        direction: "home",
        drivers: [],
        gapCount: 0,
        nonAccountMembers: [],
      },
    ],
  },
};

export const OfferingSeatsWithPicker: Story = {
  args: {
    directions: [
      {
        direction: "there",
        driverPicker: <p className="p-4 text-sm">Guest picker goes here</p>,
        entry: {
          direction: "there",
          entryId: "e-1",
          routeName: "Coast road",
          seatCount: 3,
          status: TransportationStatus.DrivingWithSeats,
          uid: "me",
        },
        spareSeatCount: 2,
      },
      { direction: "home" },
    ],
  },
};

export const ActionFailed: Story = {
  args: { actionError: "Your car is full" },
};
