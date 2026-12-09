import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { TransportationMode } from "@/lib/types/activity";
import { ProposeActivityOptionalFieldsView } from "./ProposeActivityOptionalFieldsView";
import { SCREEN_ACTIVITIES_COPY } from "./ScreenActivities.copy";

const meta: Meta<typeof ProposeActivityOptionalFieldsView> = {
  component: ProposeActivityOptionalFieldsView,
  args: {
    values: {
      groupSizeMin: "",
      groupSizeMax: "",
      costPerPerson: "",
      transport: "",
    },
    onChange: fn(),
  },
};

export default meta;

type Story = StoryObj<typeof ProposeActivityOptionalFieldsView>;

export const Empty: Story = {};

export const Filled: Story = {
  args: {
    values: {
      groupSizeMin: "2",
      groupSizeMax: "6",
      costPerPerson: "35",
      transport: TransportationMode.PublicTransit,
    },
  },
};

export const GroupSizeError: Story = {
  args: {
    values: {
      groupSizeMin: "8",
      groupSizeMax: "3",
      costPerPerson: "",
      transport: "",
    },
    groupSizeError: SCREEN_ACTIVITIES_COPY.groupSizeInvalid,
  },
};

export const InvalidCost: Story = {
  args: {
    values: {
      groupSizeMin: "",
      groupSizeMax: "",
      costPerPerson: "-5",
      transport: "",
    },
    costError: SCREEN_ACTIVITIES_COPY.costInvalid,
  },
};
