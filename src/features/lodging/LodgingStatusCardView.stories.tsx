import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { LodgingStatusCardView } from "./LodgingStatusCardView";
import { LODGING_STATUS_CARD_COPY } from "./LodgingStatusCardView.copy";
import { LodgingStatus } from "@/lib/types/lodging";
import type { Stop } from "@/lib/types/trip";

const mockStop: Stop = {
  stopId: "stop-1",
  tripId: "trip-1",
  name: "Seattle",
  startDate: new Date("2027-01-07T00:00:00Z"),
  endDate: new Date("2027-01-12T00:00:00Z"),
  order: 0,
  memberUids: ["user-1"],
};

const meta: Meta<typeof LodgingStatusCardView> = {
  component: LodgingStatusCardView,
  args: {
    currentStatus: undefined,
    onSave: fn(() => Promise.resolve()),
    stop: mockStop,
  },
};

export default meta;

type Story = StoryObj<typeof LodgingStatusCardView>;

export const NotAnswered: Story = {};

export const NeedLodging: Story = {
  args: { currentStatus: LodgingStatus.NeedLodging },
};

export const HaveOwnPlace: Story = {
  args: { currentStatus: LodgingStatus.SecuredPrivate },
};

export const Hosting: Story = {
  args: {
    currentStatus: LodgingStatus.SecuredCapacity,
    guestCount: 4,
    spareBedCount: 2,
  },
};

export const HostingWithGuests: Story = {
  args: {
    currentStatus: LodgingStatus.SecuredCapacity,
    guestCount: 4,
    guestNames: ["Jordan", "Taylor"],
    spareBedCount: 2,
  },
};

export const ConfirmingStopHosting: Story = {
  args: {
    currentStatus: LodgingStatus.SecuredCapacity,
    guestCount: 4,
    guestNames: ["Taylor"],
    invitedNames: ["Jordan"],
    spareBedCount: 3,
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: LODGING_STATUS_CARD_COPY.edit }),
    );
    await userEvent.click(
      canvas.getByLabelText(LODGING_STATUS_CARD_COPY.needLodgingLabel),
    );
    await userEvent.click(
      canvas.getByRole("button", {
        name: LODGING_STATUS_CARD_COPY.updateLodging,
      }),
    );
  },
};

export const StayingWithHost: Story = {
  args: { currentStatus: LodgingStatus.SharingWith, sharingWithName: "Sam" },
};

export const ChoosingToHost: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByLabelText(LODGING_STATUS_CARD_COPY.securedCapacityLabel),
    );
  },
};

export const SaveFailed: Story = {
  args: { onSave: fn(() => Promise.reject(new Error("Network error"))) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByLabelText(LODGING_STATUS_CARD_COPY.needLodgingLabel),
    );
    await userEvent.click(
      canvas.getByRole("button", {
        name: LODGING_STATUS_CARD_COPY.updateLodging,
      }),
    );
  },
};
