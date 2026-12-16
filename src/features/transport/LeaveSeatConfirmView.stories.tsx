import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { LeaveSeatConfirmView } from "./LeaveSeatConfirmView";

const meta: Meta<typeof LeaveSeatConfirmView> = {
  component: LeaveSeatConfirmView,
  args: {
    driverName: "Sam Chen",
    onCancel: fn(),
    onConfirm: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof LeaveSeatConfirmView>;

export const Default: Story = {};
