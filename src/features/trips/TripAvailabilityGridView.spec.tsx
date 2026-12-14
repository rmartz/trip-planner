import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TripAvailabilityGridView } from "./TripAvailabilityGridView";
import { TRIP_AVAILABILITY_GRID_COPY } from "./TripAvailabilityGridView.copy";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Jun 10–12
const DATES = [
  new Date("2025-06-10T00:00:00"),
  new Date("2025-06-11T00:00:00"),
  new Date("2025-06-12T00:00:00"),
];

describe("Criterion 1 — grid renders a cell for each date in the trip range", () => {
  it("renders a cell for every date in the dates array", () => {
    render(
      <TripAvailabilityGridView
        dates={DATES}
        myAvailableDates={new Set()}
        isLoading={false}
        onToggleDates={vi.fn()}
      />,
    );

    expect(screen.getByTestId("avail-input-cell-2025-06-10")).toBeDefined();
    expect(screen.getByTestId("avail-input-cell-2025-06-11")).toBeDefined();
    expect(screen.getByTestId("avail-input-cell-2025-06-12")).toBeDefined();
  });

  it("shows a loading state when isLoading is true", () => {
    render(
      <TripAvailabilityGridView
        dates={[]}
        myAvailableDates={new Set()}
        isLoading={true}
        onToggleDates={vi.fn()}
      />,
    );

    expect(
      screen.getByText(TRIP_AVAILABILITY_GRID_COPY.loadingText),
    ).toBeDefined();
  });
});

// A pointer press or move with the main button held.
const PRESS = { pointerId: 1, isPrimary: true, buttons: 1 };
const RELEASE = { pointerId: 1, isPrimary: true, buttons: 0 };
// Another finger, touching while the first one drags.
const SECOND_FINGER = { pointerId: 2, isPrimary: false, buttons: 1 };

function renderGrid(myAvailableDates = new Set<string>()) {
  const onToggleDates = vi.fn();
  const grid = (saved: Set<string>) => (
    <TripAvailabilityGridView
      dates={DATES}
      myAvailableDates={saved}
      isLoading={false}
      onToggleDates={onToggleDates}
    />
  );
  const { rerender } = render(grid(myAvailableDates));
  return {
    cell10: screen.getByTestId("avail-input-cell-2025-06-10"),
    cell11: screen.getByTestId("avail-input-cell-2025-06-11"),
    cell12: screen.getByTestId("avail-input-cell-2025-06-12"),
    onToggleDates,
    showSaved: (saved: Set<string>) => {
      rerender(grid(saved));
    },
  };
}

describe("Criterion 2 — tap or drag to toggle availability", () => {
  it("calls onToggleDates with the date key when a cell is clicked", () => {
    const { cell10, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerUp(cell10, RELEASE);
    expect(onToggleDates).toHaveBeenCalledWith(["2025-06-10"]);
  });

  it("saves a drag once", () => {
    const { cell10, cell11, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerEnter(cell11, PRESS);
    fireEvent.pointerUp(cell11, RELEASE);
    expect(onToggleDates).toHaveBeenCalledTimes(1);
  });

  it("includes dates a fast drag skipped over", () => {
    const { cell10, cell12, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerEnter(cell12, PRESS);
    fireEvent.pointerUp(cell12, RELEASE);
    expect(onToggleDates).toHaveBeenCalledWith([
      "2025-06-10",
      "2025-06-11",
      "2025-06-12",
    ]);
  });

  it("drops dates the drag backed out of before release", () => {
    const { cell10, cell11, cell12, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerEnter(cell12, PRESS);
    fireEvent.pointerEnter(cell11, PRESS);
    fireEvent.pointerUp(cell11, RELEASE);
    expect(onToggleDates).toHaveBeenCalledWith(["2025-06-10", "2025-06-11"]);
  });

  it("saves the range when the drag leaves the grid", () => {
    const { cell10, cell11, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerEnter(cell11, PRESS);
    fireEvent.pointerLeave(cell11, { ...PRESS, relatedTarget: document.body });
    expect(onToggleDates).toHaveBeenCalledWith(["2025-06-10", "2025-06-11"]);
  });

  it("saves nothing when the drag is cancelled", () => {
    const { cell10, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerCancel(cell10, RELEASE);
    fireEvent.pointerUp(cell10, RELEASE);
    expect(onToggleDates).not.toHaveBeenCalled();
  });

  it("ignores a right-click", () => {
    const { cell10, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell10, { ...PRESS, button: 2, buttons: 2 });
    fireEvent.pointerUp(cell10, RELEASE);
    expect(onToggleDates).not.toHaveBeenCalled();
  });

  it("drops the drag when the pointer comes back with no button held", () => {
    const { cell10, cell12, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerEnter(cell12, RELEASE);
    fireEvent.pointerUp(cell12, RELEASE);
    expect(onToggleDates).not.toHaveBeenCalled();
  });

  it("saves nothing when the pointer leaves with no button held", () => {
    const { cell10, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerLeave(cell10, {
      ...RELEASE,
      relatedTarget: document.body,
    });
    expect(onToggleDates).not.toHaveBeenCalled();
  });

  it("ignores a macOS Ctrl+click", () => {
    const { cell10, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell10, { ...PRESS, ctrlKey: true });
    fireEvent.pointerUp(cell10, RELEASE);
    expect(onToggleDates).not.toHaveBeenCalled();
  });

  it("releases a touch captured by the square so a finger can drag on", () => {
    const { cell10 } = renderGrid();
    const square = cell10.lastElementChild as HTMLElement;
    const releasePointerCapture = vi.fn();
    Object.assign(square, {
      hasPointerCapture: () => true,
      releasePointerCapture,
    });
    fireEvent.pointerDown(square, PRESS);
    expect(releasePointerCapture).toHaveBeenCalledWith(PRESS.pointerId);
  });

  it("ignores a second finger touching a date", () => {
    const { cell10, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell10, SECOND_FINGER);
    fireEvent.pointerUp(cell10, SECOND_FINGER);
    expect(onToggleDates).not.toHaveBeenCalled();
  });

  it("keeps the first finger's range when a second finger touches a date", () => {
    const { cell10, cell11, cell12, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerEnter(cell11, PRESS);
    fireEvent.pointerEnter(cell12, SECOND_FINGER);
    fireEvent.pointerUp(cell11, RELEASE);
    expect(onToggleDates).toHaveBeenCalledWith(["2025-06-10", "2025-06-11"]);
  });

  it("does not save the drag when a second finger lifts", () => {
    const { cell10, cell12, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerUp(cell12, SECOND_FINGER);
    expect(onToggleDates).not.toHaveBeenCalled();
  });

  it("toggles one date on a click sent without a pointer", () => {
    const { cell11, onToggleDates } = renderGrid();
    fireEvent.click(cell11, { detail: 0 });
    expect(onToggleDates).toHaveBeenCalledWith(["2025-06-11"]);
  });

  it("toggles one date on a screen reader press in Firefox", () => {
    const { cell11, onToggleDates } = renderGrid();
    fireEvent(
      cell11,
      new PointerEvent("click", { bubbles: true, detail: 1, pointerType: "" }),
    );
    expect(onToggleDates).toHaveBeenCalledWith(["2025-06-11"]);
  });

  it("toggles once for a tap and the click that follows it", () => {
    const { cell11, onToggleDates } = renderGrid();
    fireEvent.pointerDown(cell11, PRESS);
    fireEvent.pointerUp(cell11, RELEASE);
    fireEvent(
      cell11,
      new PointerEvent("click", {
        bubbles: true,
        detail: 1,
        pointerType: "mouse",
      }),
    );
    expect(onToggleDates).toHaveBeenCalledTimes(1);
  });
});

describe("Drag preview", () => {
  it("shows dates as marked before the drag is released", () => {
    const { cell10, cell11, cell12 } = renderGrid();
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerEnter(cell12, PRESS);
    expect(cell11.dataset["mine"]).toBe("true");
  });

  it("shows dates as cleared when the drag starts on a marked date", () => {
    const { cell10, cell11 } = renderGrid(
      new Set(["2025-06-10", "2025-06-11"]),
    );
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerEnter(cell11, PRESS);
    expect(cell11.dataset["mine"]).toBe("false");
  });

  it("goes back to the saved dates when the drag is cancelled", () => {
    const { cell10 } = renderGrid(new Set(["2025-06-10"]));
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerCancel(cell10, RELEASE);
    expect(cell10.dataset["mine"]).toBe("true");
  });

  it("keeps the result after release until the saved dates change", () => {
    const { cell10, showSaved } = renderGrid();
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerUp(cell10, RELEASE);
    showSaved(new Set());
    expect(cell10.dataset["mine"]).toBe("true");
  });

  it("shows the saved dates again after a save is rolled back", () => {
    const { cell10, showSaved } = renderGrid();
    fireEvent.pointerDown(cell10, PRESS);
    fireEvent.pointerUp(cell10, RELEASE);
    showSaved(new Set(["2025-06-10"]));
    showSaved(new Set());
    expect(cell10.dataset["mine"]).toBe("false");
  });
});

describe("Criterion 3 — my own availability is reflected in cell state", () => {
  it("gives data-mine='true' for dates in myAvailableDates", () => {
    render(
      <TripAvailabilityGridView
        dates={DATES}
        myAvailableDates={new Set(["2025-06-10"])}
        isLoading={false}
        onToggleDates={vi.fn()}
      />,
    );

    const cell = screen.getByTestId("avail-input-cell-2025-06-10");
    expect(cell.dataset["mine"]).toBe("true");
  });

  it("gives data-mine='false' for dates not in myAvailableDates", () => {
    render(
      <TripAvailabilityGridView
        dates={DATES}
        myAvailableDates={new Set(["2025-06-11"])}
        isLoading={false}
        onToggleDates={vi.fn()}
      />,
    );

    const cell = screen.getByTestId("avail-input-cell-2025-06-10");
    expect(cell.dataset["mine"]).toBe("false");
  });
});

describe("Telling the two states apart without color", () => {
  it("shows a check mark on a marked date", () => {
    const { cell10 } = renderGrid(new Set(["2025-06-10"]));
    expect(cell10.querySelector("svg")).not.toBeNull();
  });

  it("shows no check mark on an unmarked date", () => {
    const { cell10 } = renderGrid();
    expect(cell10.querySelector("svg")).toBeNull();
  });
});

describe("Legend", () => {
  it("explains marked dates", () => {
    renderGrid();
    expect(
      screen.getByText(TRIP_AVAILABILITY_GRID_COPY.legendMarked),
    ).toBeDefined();
  });

  it("explains unmarked dates", () => {
    renderGrid();
    expect(
      screen.getByText(TRIP_AVAILABILITY_GRID_COPY.legendUnmarked),
    ).toBeDefined();
  });
});
