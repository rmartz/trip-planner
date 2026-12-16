import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ActionRow } from "./action-row";
import { Button } from "./button";

const meta: Meta<typeof ActionRow> = {
  component: ActionRow,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj<typeof ActionRow>;

export const PrimaryAndCancel: Story = {
  args: {
    primary: <Button>Create trip</Button>,
    children: <Button variant="outline">Cancel</Button>,
  },
};

export const Destructive: Story = {
  args: {
    primary: <Button variant="destructive">Remove leg</Button>,
    children: <Button variant="outline">Keep it</Button>,
  },
};

export const PrimaryOnly: Story = {
  args: {
    primary: <Button>Add to plan</Button>,
  },
};
