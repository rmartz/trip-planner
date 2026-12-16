import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ACTIVITY_PIN_MENU_COPY } from "@/features/activities";
import { TimeOfDaySlot } from "@/lib/types/activity";
import { TripRole } from "@/lib/types/trip";
import {
  ActivitiesTripPageView,
  type ActivitiesTripPageViewProps,
  type ActivityProposal,
} from "../ActivitiesTripPageView";
import { ACTIVITIES_TRIP_PAGE_COPY } from "../ActivitiesTripPageView.copy";

function makeProposal(
  overrides: Partial<ActivityProposal> = {},
): ActivityProposal {
  return {
    proposalId: "prop-1",
    name: "Ferry to Bainbridge",
    proposerName: "Alice",
    counts: { yes: 1, maybe: 0, no: 0 },
    userVote: undefined,
    pin: { pinned: false },
    ...overrides,
  };
}

function renderView(overrides: Partial<ActivitiesTripPageViewProps> = {}) {
  return render(
    <ActivitiesTripPageView
      proposals={[makeProposal()]}
      isLoading={false}
      isError={false}
      role={TripRole.Planner}
      onVote={vi.fn()}
      onPinChange={vi.fn()}
      {...overrides}
    />,
  );
}

const MENU_NAME = ACTIVITY_PIN_MENU_COPY.menuLabel("Ferry to Bainbridge");

describe("ActivitiesTripPageView pins", () => {
  it("shows Planners the pin menu", () => {
    renderView();
    expect(screen.queryByRole("button", { name: MENU_NAME })).not.toBeNull();
  });

  it("hides the pin menu from Guests", () => {
    renderView({ role: TripRole.Guest });
    expect(screen.queryByRole("button", { name: MENU_NAME })).toBeNull();
  });

  it("tags a pinned activity for every viewer", () => {
    renderView({
      role: TripRole.Guest,
      proposals: [makeProposal({ pin: { pinned: true } })],
    });
    expect(screen.getByTestId("activity-pin-tag").textContent).toBe(
      ACTIVITIES_TRIP_PAGE_COPY.pinnedTag,
    );
  });

  it("names the slot of a slot-pinned activity", () => {
    renderView({
      proposals: [
        makeProposal({ pin: { pinned: true, slot: TimeOfDaySlot.Evening } }),
      ],
    });
    expect(screen.getByTestId("activity-pin-tag").textContent).toBe(
      ACTIVITIES_TRIP_PAGE_COPY.pinnedToSlotTag(TimeOfDaySlot.Evening),
    );
  });

  it("shows no tag on an unpinned activity", () => {
    renderView();
    expect(screen.queryByTestId("activity-pin-tag")).toBeNull();
  });

  it("passes the chosen pin with the activity id", async () => {
    const onPinChange = vi.fn();
    renderView({ onPinChange });
    fireEvent.click(screen.getByRole("button", { name: MENU_NAME }));
    fireEvent.click(
      await screen.findByRole("menuitemradio", {
        name: ACTIVITY_PIN_MENU_COPY.anyTimeOption,
      }),
    );
    expect(onPinChange).toHaveBeenCalledWith("prop-1", { pinned: true });
  });

  it("marks the menu busy while the activity's pin saves", () => {
    renderView({ pendingPinIds: ["prop-1"] });
    expect(
      screen.getByRole("button", { name: MENU_NAME }).getAttribute("aria-busy"),
    ).toBe("true");
  });

  it("shows an error on an activity whose pin failed", () => {
    renderView({ failedPinIds: ["prop-1"] });
    expect(screen.getByRole("alert").textContent).toBe(
      ACTIVITIES_TRIP_PAGE_COPY.pinErrorText,
    );
  });
});
