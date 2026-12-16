import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Badge } from "./badge";

const meta: Meta<typeof Badge> = {
  component: Badge,
  tags: ["autodocs"],
  args: {
    children: "3 going",
  },
};

export default meta;

type Story = StoryObj<typeof Badge>;

export const Outline: Story = {
  args: { variant: "outline" },
};

export const Solid: Story = {
  args: { variant: "solid" },
};

export const Warning: Story = {
  args: { variant: "warning", children: "1 gap" },
};
