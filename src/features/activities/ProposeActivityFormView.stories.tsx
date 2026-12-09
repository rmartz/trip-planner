import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import {
  TimeOfDaySlot,
  TimeOfDaySlotType,
  TransportationMode,
} from "@/lib/types/activity";
import { ProposeActivityFormView } from "./ProposeActivityFormView";
import { SCREEN_ACTIVITIES_COPY } from "./ScreenActivities.copy";

const meta: Meta<typeof ProposeActivityFormView> = {
  component: ProposeActivityFormView,
  args: {
    onSubmit: fn(),
    onCancel: fn(),
    isSubmitting: false,
  },
};

export default meta;

type Story = StoryObj<typeof ProposeActivityFormView>;

export const Default: Story = {};

export const Submitting: Story = {
  args: {
    isSubmitting: true,
  },
};

export const Editing: Story = {
  args: {
    initialValues: {
      name: "Kayak Lake Union",
      description: "Rent kayaks at the south end.",
      estimatedDurationMinutes: 120,
      timeOfDaySlot: {
        type: TimeOfDaySlotType.MustOccurIn,
        slots: [TimeOfDaySlot.Afternoon],
      },
      groupSize: { min: 2, max: 6 },
      costPerPerson: 35,
      transportationRequired: TransportationMode.Walking,
    },
  },
};

export const SaveFailed: Story = {
  args: {
    submitError: SCREEN_ACTIVITIES_COPY.saveError,
  },
};
