import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { TransportationStatus } from "@/lib/types/transportation";
import { TransportStatusCardView } from "./TransportStatusCardView";

const meta: Meta<typeof TransportStatusCardView> = {
  component: TransportStatusCardView,
  args: {
    currentStatus: undefined,
    direction: "there",
    onSave: fn(() => Promise.resolve()),
  },
};

export default meta;

type Story = StoryObj<typeof TransportStatusCardView>;

export const NotAnswered: Story = {};

export const NotAnsweredHome: Story = { args: { direction: "home" } };

export const NeedRide: Story = {
  args: { currentStatus: TransportationStatus.NeedTransportation },
};

export const Driving: Story = {
  args: {
    currentStatus: TransportationStatus.Driving,
    routeName: "I-90 from Spokane",
  },
};

export const OfferingSeats: Story = {
  args: {
    currentStatus: TransportationStatus.DrivingWithSeats,
    routeName: "I-90 from Spokane",
    seatCount: 3,
    spareSeatCount: 2,
  },
};

export const MakingOwnWay: Story = {
  args: { currentStatus: TransportationStatus.FlyingOrOther },
};

export const RidingWithDriver: Story = {
  args: {
    currentStatus: TransportationStatus.RidingWith,
    ridingWithName: "Marco",
  },
};

export const SaveFails: Story = {
  args: {
    currentStatus: undefined,
    onSave: fn(() => Promise.reject(new Error("Your car is full"))),
  },
};
