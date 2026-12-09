import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import {
  type TransportGuestDirectionSummary,
  TransportGuestOverviewView,
  type TransportSeatOffer,
} from "./TransportGuestOverviewView";

function makeOffer(
  overrides: Partial<TransportSeatOffer> = {},
): TransportSeatOffer {
  return {
    driverName: "Marco",
    driverUid: "driver-1",
    routeName: "Coast road",
    seatsLeft: 3,
    status: "pending",
    ...overrides,
  };
}

function makeDirection(
  overrides: Partial<TransportGuestDirectionSummary> = {},
): TransportGuestDirectionSummary {
  return { direction: "there", offers: [makeOffer()], ...overrides };
}

const meta: Meta<typeof TransportGuestOverviewView> = {
  component: TransportGuestOverviewView,
  args: {
    directions: [
      makeDirection(),
      makeDirection({ direction: "home", offers: [] }),
    ],
    onClaimSeat: fn(),
    onDeclineSeat: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof TransportGuestOverviewView>;

export const PendingOffer: Story = {};

export const Riding: Story = {
  args: {
    directions: [
      makeDirection({ offers: [makeOffer({ status: "riding" })] }),
      makeDirection({ direction: "home", offers: [] }),
    ],
  },
};

export const CarFull: Story = {
  args: {
    directions: [makeDirection({ offers: [makeOffer({ seatsLeft: 0 })] })],
  },
};

export const MultipleOffers: Story = {
  args: {
    directions: [
      makeDirection({
        offers: [
          makeOffer(),
          makeOffer({
            driverName: "Priya",
            driverUid: "driver-2",
            routeName: "",
            seatsLeft: 1,
          }),
        ],
      }),
      makeDirection({ direction: "home" }),
    ],
  },
};

export const NoOffers: Story = {
  args: {
    directions: [
      makeDirection({ offers: [] }),
      makeDirection({ direction: "home", offers: [] }),
    ],
  },
};
