import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  type TransportPlannerDirectionSummary,
  TransportPlannerOverviewView,
  type TransportPlannerOverviewViewProps,
} from "./TransportPlannerOverviewView";
import { TRANSPORT_PLANNER_OVERVIEW_COPY as COPY } from "./TransportPlannerOverviewView.copy";

afterEach(cleanup);

function makeSummary(
  overrides: Partial<TransportPlannerDirectionSummary> = {},
): TransportPlannerDirectionSummary {
  return {
    demand: { driving: 1, haveOwn: 2, needRide: 3, noReply: 4, riding: 0 },
    direction: "there",
    drivers: [],
    gapCount: 0,
    nonAccountMembers: [],
    ...overrides,
  };
}

function renderView(
  overrides: Partial<TransportPlannerOverviewViewProps> = {},
) {
  const props: TransportPlannerOverviewViewProps = {
    directions: [makeSummary()],
    onToggleMemberSortedOwn: vi.fn(),
    ...overrides,
  };
  render(<TransportPlannerOverviewView {...props} />);
  return props;
}

describe("TransportPlannerOverviewView", () => {
  it("renders a section per direction", () => {
    renderView({
      directions: [
        makeSummary({ direction: "there" }),
        makeSummary({ direction: "home" }),
      ],
    });
    expect(screen.getAllByTestId("transport-direction-section").length).toBe(2);
  });

  it("headings each section by direction", () => {
    renderView({ directions: [makeSummary({ direction: "home" })] });
    expect(screen.getByText(COPY.directionHeadings.home)).toBeDefined();
  });

  it("shows the number of members who need a ride", () => {
    renderView({
      directions: [
        makeSummary({
          demand: {
            driving: 0,
            haveOwn: 0,
            needRide: 7,
            noReply: 0,
            riding: 0,
          },
        }),
      ],
    });
    expect(
      screen.getByText(COPY.demandNeedRide).nextElementSibling?.textContent,
    ).toBe("7");
  });

  it("shows the number of members with no reply", () => {
    renderView({
      directions: [
        makeSummary({
          demand: {
            driving: 0,
            haveOwn: 0,
            needRide: 0,
            noReply: 5,
            riding: 0,
          },
        }),
      ],
    });
    expect(
      screen.getByText(COPY.demandNoReply).nextElementSibling?.textContent,
    ).toBe("5");
  });

  it("shows a shortfall pill when seats are short", () => {
    renderView({ directions: [makeSummary({ gapCount: 2 })] });
    expect(screen.getByText(COPY.gapPill(2))).toBeDefined();
  });

  it("shows the covered pill when there is no gap", () => {
    renderView({ directions: [makeSummary({ gapCount: 0 })] });
    expect(screen.getByText(COPY.okPill)).toBeDefined();
  });

  it("shows the no-drivers text without drivers", () => {
    renderView();
    expect(screen.getByText(COPY.noDriversText)).toBeDefined();
  });

  it("shows a driver with their route", () => {
    renderView({
      directions: [
        makeSummary({
          drivers: [
            {
              driverName: "Marco",
              offeredCount: 2,
              routeName: "Coast road",
              seatCount: 4,
              seatsLeft: 1,
              uid: "driver-1",
            },
          ],
        }),
      ],
    });
    expect(
      screen.getByText(COPY.driverLine("Marco", "Coast road")),
    ).toBeDefined();
  });

  it("shows a driver's free seats", () => {
    renderView({
      directions: [
        makeSummary({
          drivers: [
            {
              driverName: "Marco",
              offeredCount: 2,
              routeName: "",
              seatCount: 4,
              seatsLeft: 1,
              uid: "driver-1",
            },
          ],
        }),
      ],
    });
    expect(
      screen.getByText(
        (text) =>
          text.includes(COPY.seatsLeftLabel(1, 4)) &&
          text.includes(COPY.offeredLabel(2)),
      ),
    ).toBeDefined();
  });

  it("hides the non-account members card without any", () => {
    renderView();
    expect(screen.queryByText(COPY.nonAccountMembersTitle)).toBeNull();
  });

  it("shows a non-account member's checked state", () => {
    renderView({
      directions: [
        makeSummary({
          nonAccountMembers: [
            { memberId: "nam-riley", name: "Riley", sortedOwnTransport: true },
          ],
        }),
      ],
    });
    expect(screen.getByLabelText<HTMLInputElement>("Riley").checked).toBe(true);
  });

  it("toggles a non-account member for the section's direction", () => {
    const { onToggleMemberSortedOwn } = renderView({
      directions: [
        makeSummary({
          direction: "home",
          nonAccountMembers: [
            { memberId: "nam-riley", name: "Riley", sortedOwnTransport: false },
          ],
        }),
      ],
    });
    fireEvent.click(screen.getByLabelText("Riley"));
    expect(onToggleMemberSortedOwn).toHaveBeenCalledWith(
      "home",
      "nam-riley",
      true,
    );
  });
});
