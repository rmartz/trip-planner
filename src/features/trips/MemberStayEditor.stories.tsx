import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { MemberStayEditor } from "./MemberStayEditor";
import { MEMBER_STAY_EDITOR_COPY } from "./MemberStayEditor.copy";

const RANGE = { startDate: "2027-06-10", endDate: "2027-06-15" };

const meta: Meta<typeof MemberStayEditor> = {
  component: MemberStayEditor,
  args: {
    memberId: "member-1",
    range: RANGE,
    stay: {},
    onSave: fn(() => Promise.resolve()),
  },
};

export default meta;

type Story = StoryObj<typeof MemberStayEditor>;

export const WholeTripReadOnly: Story = {};

export const PartialStayReadOnly: Story = {
  args: { stay: { arrivalDate: "2027-06-11", departureDate: "2027-06-13" } },
};

export const Editable: Story = {
  args: { canEdit: true, stay: { arrivalDate: "2027-06-12" } },
};

export const Editing: Story = {
  args: { canEdit: true, stay: { departureDate: "2027-06-13" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: MEMBER_STAY_EDITOR_COPY.editDates }),
    );
    await expect(
      canvas.getByLabelText(MEMBER_STAY_EDITOR_COPY.arrivalLabel),
    ).toBeVisible();
  },
};
