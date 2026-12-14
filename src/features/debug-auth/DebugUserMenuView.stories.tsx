import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TEST_CAST, TEST_PROFILES } from "@/lib/debug-auth/test-profiles";
import { DEBUG_USER_MENU_COPY } from "./DebugUserMenuView.copy";
import { DebugUserMenuView } from "./DebugUserMenuView";

const meta: Meta<typeof DebugUserMenuView> = {
  component: DebugUserMenuView,
  args: {
    currentUser: TEST_CAST.alex,
    onSelect: () => undefined,
    profiles: TEST_PROFILES,
  },
};

export default meta;

type Story = StoryObj<typeof DebugUserMenuView>;

export const ViewingAsTestUser: Story = {};

export const Open: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button"));
  },
};

export const SignedOut: Story = { args: { currentUser: undefined } };

export const RealUser: Story = {
  args: { currentUser: { uid: "real-uid", email: "someone@example.com" } },
};

export const Switching: Story = {
  args: { pendingUid: TEST_CAST.jordan.uid },
};

export const WithError: Story = {
  args: { error: DEBUG_USER_MENU_COPY.endpointRefused(404) },
};
