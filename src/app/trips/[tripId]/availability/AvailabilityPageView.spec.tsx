import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  AvailabilityPageView,
  type AvailabilityPageViewProps,
} from "./AvailabilityPageView";
import { AVAILABILITY_PAGE_COPY } from "./AvailabilityPageView.copy";
import { AVAILABILITY_RESPONSES_COPY } from "@/features/trips/AvailabilityResponsesView.copy";
import type { Trip } from "@/lib/types/trip";
import type { TripAvailability } from "@/lib/types/trip-availability";
import type { UnavailableRange } from "@/lib/types/unavailable-range";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    tripId: "trip-1",
    name: "Paris Trip",
    startDate: new Date("2025-06-10T00:00:00"),
    endDate: new Date("2025-06-13T00:00:00"),
    createdAt: new Date("2025-01-01T00:00:00"),
    createdBy: "uid-1",
    memberUids: ["uid-1", "uid-2", "uid-3"],
    inviteToken: "tok-1",
    ...overrides,
  };
}

function makeTripAvailability(
  overrides: Partial<TripAvailability> = {},
): TripAvailability {
  return {
    uid: "uid-1",
    tripId: "trip-1",
    availableDates: [],
    ...overrides,
  };
}

function makeRange(
  overrides: Partial<UnavailableRange> = {},
): UnavailableRange {
  return {
    rangeId: "range-1",
    uid: "uid-1",
    startDate: new Date("2025-06-11T00:00:00"),
    endDate: new Date("2025-06-12T00:00:00"),
    note: "doctor",
    ...overrides,
  };
}

function renderView(overrides: Partial<AvailabilityPageViewProps> = {}) {
  return render(
    <AvailabilityPageView
      trip={makeTrip()}
      currentUid="uid-1"
      availability={[]}
      members={[]}
      currentUserTrips={[]}
      currentUserRanges={[]}
      isLoading={false}
      isError={false}
      saveStatus="idle"
      onSaveMyDates={vi.fn()}
      {...overrides}
    />,
  );
}

describe("AvailabilityPageView — page states", () => {
  it("renders the loading text when isLoading is true", () => {
    renderView({ trip: undefined, isLoading: true });
    expect(screen.getByText(AVAILABILITY_PAGE_COPY.loadingText)).toBeDefined();
  });

  it("renders the error text when isError is true", () => {
    renderView({ trip: undefined, isError: true });
    expect(screen.getByText(AVAILABILITY_PAGE_COPY.errorText)).toBeDefined();
  });

  it("renders the not-found text when trip is undefined", () => {
    renderView({ trip: undefined });
    expect(screen.getByText(AVAILABILITY_PAGE_COPY.notFoundText)).toBeDefined();
  });
});

describe("AvailabilityPageView — group heatmap uses saved availability", () => {
  it("counts every member who marked a date as available", () => {
    renderView({
      availability: [
        makeTripAvailability({
          uid: "uid-1",
          availableDates: ["2025-06-10", "2025-06-11"],
        }),
        makeTripAvailability({ uid: "uid-2", availableDates: ["2025-06-10"] }),
      ],
    });
    expect(screen.getByTestId("avail-cell-2025-06-10").textContent).toContain(
      "2/3",
    );
  });

  it("treats a date nobody marked as zero free", () => {
    renderView({
      availability: [
        makeTripAvailability({ uid: "uid-2", availableDates: ["2025-06-10"] }),
      ],
    });
    expect(screen.getByTestId("avail-cell-2025-06-13").textContent).toContain(
      "0/3",
    );
  });

  it("ignores availability from someone who is no longer a member", () => {
    renderView({
      availability: [
        makeTripAvailability({
          uid: "uid-gone",
          availableDates: ["2025-06-10"],
        }),
      ],
    });
    expect(screen.getByTestId("avail-cell-2025-06-10").textContent).toContain(
      "0/3",
    );
  });

  it("names members who have not responded", () => {
    renderView({
      availability: [makeTripAvailability({ uid: "uid-1" })],
      members: [
        { uid: "uid-1", displayName: "Alex" },
        { uid: "uid-2", displayName: "Jordan" },
        { uid: "uid-3", displayName: "Morgan" },
      ],
    });
    expect(screen.getByTestId("availability-responses").textContent).toContain(
      `${AVAILABILITY_RESPONSES_COPY.waitingOnPrefix}Jordan, Morgan`,
    );
  });

  it("marks a date as conflicting when a personal block overlaps another trip", () => {
    renderView({
      currentUserTrips: [makeTrip({ tripId: "trip-other" })],
      currentUserRanges: [makeRange()],
    });
    expect(
      screen.getByTestId("avail-cell-2025-06-11").dataset["conflict"],
    ).toBe("true");
  });
});

describe("AvailabilityPageView — my availability", () => {
  it("shows the viewer's saved dates as selected", () => {
    renderView({
      availability: [
        makeTripAvailability({ uid: "uid-1", availableDates: ["2025-06-12"] }),
      ],
    });
    expect(
      screen.getByTestId("avail-input-cell-2025-06-12").dataset["mine"],
    ).toBe("true");
  });

  it("shades a date I haven't marked as 'all' when every other member is free", () => {
    renderView({
      availability: [
        makeTripAvailability({ uid: "uid-2", availableDates: ["2025-06-10"] }),
        makeTripAvailability({ uid: "uid-3", availableDates: ["2025-06-10"] }),
      ],
    });
    expect(
      screen.getByTestId("avail-input-cell-2025-06-10").dataset["heat"],
    ).toBe("all");
  });

  it("leaves the viewer's own availability out of the input grid's shading", () => {
    renderView({
      availability: [
        makeTripAvailability({ uid: "uid-1", availableDates: ["2025-06-11"] }),
      ],
    });
    expect(
      screen.getByTestId("avail-input-cell-2025-06-11").dataset["heat"],
    ).toBe("none");
  });

  it("saves the viewer's dates with a tapped date added", () => {
    const onSaveMyDates = vi.fn();
    renderView({
      availability: [
        makeTripAvailability({ uid: "uid-1", availableDates: ["2025-06-12"] }),
      ],
      onSaveMyDates,
    });
    const cell = screen.getByTestId("avail-input-cell-2025-06-10");
    fireEvent.pointerDown(cell, { isPrimary: true });
    fireEvent.pointerUp(cell);
    expect(onSaveMyDates).toHaveBeenCalledWith(["2025-06-10", "2025-06-12"]);
  });

  it("saves the viewer's dates with a tapped selected date removed", () => {
    const onSaveMyDates = vi.fn();
    renderView({
      availability: [
        makeTripAvailability({
          uid: "uid-1",
          availableDates: ["2025-06-10", "2025-06-12"],
        }),
      ],
      onSaveMyDates,
    });
    const cell = screen.getByTestId("avail-input-cell-2025-06-12");
    fireEvent.pointerDown(cell, { isPrimary: true });
    fireEvent.pointerUp(cell);
    expect(onSaveMyDates).toHaveBeenCalledWith(["2025-06-10"]);
  });

  it("shows the save error message when a save fails", () => {
    renderView({ saveStatus: "error" });
    expect(screen.getByTestId("availability-save-status").textContent).toBe(
      AVAILABILITY_PAGE_COPY.saveErrorText,
    );
  });

  it("shows the saving message while a save is in flight", () => {
    renderView({ saveStatus: "saving" });
    expect(screen.getByTestId("availability-save-status").textContent).toBe(
      AVAILABILITY_PAGE_COPY.savingText,
    );
  });
});
