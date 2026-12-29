import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { StopHostingConfirmView } from "./StopHostingConfirmView";

const meta: Meta<typeof StopHostingConfirmView> = {
  component: StopHostingConfirmView,
  args: {
    guestNames: [],
    invitedNames: [],
    onCancel: fn(),
    onConfirm: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof StopHostingConfirmView>;

export const PendingInvitesOnly: Story = {
  args: { invitedNames: ["Morgan"] },
};

export const AcceptedGuestsOnly: Story = {
  args: { guestNames: ["Jordan", "Taylor"] },
};

export const GuestsAndInvites: Story = {
  args: { guestNames: ["Taylor"], invitedNames: ["Jordan", "Morgan"] },
};
