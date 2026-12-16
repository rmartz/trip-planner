import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "./avatar";

const meta: Meta<typeof Avatar> = {
  component: Avatar,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj<typeof Avatar>;

export const Initials: Story = {
  render: () => (
    <Avatar>
      <AvatarFallback>AR</AvatarFallback>
    </Avatar>
  ),
};

export const Small: Story = {
  render: () => (
    <Avatar size="sm">
      <AvatarFallback>AR</AvatarFallback>
    </Avatar>
  ),
};

export const Stack: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <AvatarGroup>
        {["AR", "JL", "MK", "SP"].map((initials) => (
          <Avatar key={initials}>
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        ))}
        <AvatarGroupCount>+2</AvatarGroupCount>
      </AvatarGroup>
      <AvatarGroup>
        {["AR", "JL", "MK"].map((initials) => (
          <Avatar key={initials} size="sm">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        ))}
      </AvatarGroup>
    </div>
  ),
};
