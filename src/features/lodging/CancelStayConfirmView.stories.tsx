import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { CancelStayConfirmView } from "./CancelStayConfirmView";

const meta: Meta<typeof CancelStayConfirmView> = {
  component: CancelStayConfirmView,
  args: {
    hostName: "Alice",
    onCancel: fn(),
    onConfirm: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof CancelStayConfirmView>;

export const Default: Story = {};
