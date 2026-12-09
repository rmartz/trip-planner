import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import {
  type TransportPlannerDirectionSummary,
  TransportPlannerOverviewView,
} from "./TransportPlannerOverviewView";

function makeSummary(
  overrides: Partial<TransportPlannerDirectionSummary> = {},
): TransportPlannerDirectionSummary {
  return {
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
      {
        driverName: "Priya",
        offeredCount: 0,
        routeName: "",
        seatCount: 3,
        seatsLeft: 3,
        uid: "driver-2",
      },
    ],
    gapCount: 0,
    nonAccountMembers: [],
    ...overrides,
  };
}

const meta: Meta<typeof TransportPlannerOverviewView> = {
  component: TransportPlannerOverviewView,
  args: {
    directions: [makeSummary(), makeSummary({ direction: "home" })],
    onToggleMemberSortedOwn: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof TransportPlannerOverviewView>;

export const Covered: Story = {};

export const SeatsShort: Story = {
  args: {
    directions: [
      makeSummary({ gapCount: 3 }),
      makeSummary({ direction: "home" }),
    ],
  },
};

export const NoDrivers: Story = {
  args: {
    directions: [
      makeSummary({ drivers: [], gapCount: 4 }),
      makeSummary({ direction: "home", drivers: [], gapCount: 4 }),
    ],
  },
};

export const WithNonAccountMembers: Story = {
  args: {
    directions: [
      makeSummary({
        nonAccountMembers: [
          { memberId: "nam-riley", name: "Riley", sortedOwnTransport: false },
          { memberId: "nam-jo", name: "Jo", sortedOwnTransport: true },
        ],
      }),
      makeSummary({ direction: "home" }),
    ],
  },
};
