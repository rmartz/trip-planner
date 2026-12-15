import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { DeclineAcceptedOfferConfirmView } from "./DeclineAcceptedOfferConfirmView";

const meta: Meta<typeof DeclineAcceptedOfferConfirmView> = {
  component: DeclineAcceptedOfferConfirmView,
  args: {
    hostName: "Alice",
    onCancel: fn(),
    onConfirm: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof DeclineAcceptedOfferConfirmView>;

export const Default: Story = {};
