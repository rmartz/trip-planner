import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { LodgingGuestOfferStatus, LodgingVisibility } from "@/features/lodging";
import { LodgingStatus } from "@/lib/types/lodging";
import type { Stop } from "@/lib/types/trip";
import { LodgingPageView } from "./LodgingPageView";

const stop: Stop = {
  endDate: new Date("2027-01-12T00:00:00.000Z"),
  memberUids: ["me", "host"],
  name: "Seattle",
  order: 0,
  startDate: new Date("2027-01-07T00:00:00.000Z"),
  stopId: "stop-1",
  tripId: "trip-1",
};

const meta: Meta<typeof LodgingPageView> = {
  component: LodgingPageView,
  args: {
    currentStatus: LodgingStatus.NeedLodging,
    guestSummary: {
      offers: [
        {
          bedCount: 2,
          hostName: "Sam Chen",
          offerId: "host",
          offerLabel: "Seattle",
          status: LodgingGuestOfferStatus.Pending,
        },
      ],
      sortedOwnLodging: false,
      stop,
    },
    onRespondToOffer: fn(),
    onSaveOwnStatus: fn(() => Promise.resolve()),
    onToggleMemberSortedOwn: fn(),
    onToggleSortedOwn: fn(),
    stop,
  },
};

export default meta;

type Story = StoryObj<typeof LodgingPageView>;

export const GuestWithOffer: Story = {};

export const GuestStayingWithHost: Story = {
  args: {
    currentStatus: LodgingStatus.SharingWith,
    guestSummary: {
      offers: [
        {
          bedCount: 2,
          hostName: "Sam Chen",
          offerId: "host",
          offerLabel: "Seattle",
          status: LodgingGuestOfferStatus.Accepted,
        },
      ],
      sortedOwnLodging: false,
      stop,
    },
    sharingWithName: "Sam Chen",
  },
};

export const Planner: Story = {
  args: {
    currentStatus: LodgingStatus.SecuredPrivate,
    plannerSummary: {
      demand: { haveOwn: 2, needLodging: 2, noReply: 1, sharing: 1 },
      nonAccountMembers: [
        { memberId: "nam-riley", name: "Riley", sortedOwnLodging: false },
      ],
      stop,
      supply: [
        {
          bedCount: 1,
          hostName: "Sam Chen",
          inviteeCount: 2,
          offerLabel: "Sam Chen",
          visibility: LodgingVisibility.InviteOnly,
        },
      ],
    },
  },
};

export const Hosting: Story = {
  args: {
    currentStatus: LodgingStatus.SecuredCapacity,
    guestCount: 2,
    guestNames: ["Taylor"],
    guestSummary: { offers: [], sortedOwnLodging: true, stop },
    spareBedCount: 1,
    hostPicker: (
      <p className="p-4 text-sm text-muted-foreground">Host guest picker</p>
    ),
  },
};

export const ActionFailed: Story = {
  args: { actionError: "This offer is full" },
};
