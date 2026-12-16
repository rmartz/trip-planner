import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "./sheet";

const meta: Meta<typeof Sheet> = {
  component: Sheet,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj<typeof Sheet>;

export const OpenLeft: Story = {
  render: () => (
    <Sheet defaultOpen>
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>Trip Planner</SheetTitle>
          <SheetDescription>Signed in as Alex Rivera</SheetDescription>
        </SheetHeader>
      </SheetContent>
    </Sheet>
  ),
};
