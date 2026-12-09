import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TransportationMode } from "@/lib/types/activity";
import {
  type ProposeActivityOptionalFieldsValues,
  ProposeActivityOptionalFieldsView,
} from "./ProposeActivityOptionalFieldsView";
import { SCREEN_ACTIVITIES_COPY } from "./ScreenActivities.copy";

afterEach(cleanup);

const COPY = SCREEN_ACTIVITIES_COPY;

function makeValues(
  overrides: Partial<ProposeActivityOptionalFieldsValues> = {},
): ProposeActivityOptionalFieldsValues {
  return {
    groupSizeMin: "3",
    groupSizeMax: "9",
    costPerPerson: "27",
    transport: TransportationMode.Walking,
    ...overrides,
  };
}

describe("ProposeActivityOptionalFieldsView", () => {
  it("shows the given group size minimum", () => {
    render(
      <ProposeActivityOptionalFieldsView
        values={makeValues()}
        onChange={vi.fn()}
      />,
    );
    const input = screen.getByLabelText(COPY.groupSizeMinLabel);
    expect(input instanceof HTMLInputElement && input.value).toBe("3");
  });

  it("reports a changed cost with the other values kept", () => {
    const onChange = vi.fn();
    render(
      <ProposeActivityOptionalFieldsView
        values={makeValues()}
        onChange={onChange}
      />,
    );
    fireEvent.change(screen.getByLabelText(COPY.costLabel), {
      target: { value: "40" },
    });
    expect(onChange).toHaveBeenCalledWith(makeValues({ costPerPerson: "40" }));
  });

  it("reports a changed transport mode", () => {
    const onChange = vi.fn();
    render(
      <ProposeActivityOptionalFieldsView
        values={makeValues()}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByLabelText(COPY.transportPrivate));
    expect(onChange).toHaveBeenCalledWith(
      makeValues({ transport: TransportationMode.Private }),
    );
  });

  it("shows the group size error when given", () => {
    render(
      <ProposeActivityOptionalFieldsView
        values={makeValues()}
        onChange={vi.fn()}
        groupSizeError={COPY.groupSizeInvalid}
      />,
    );
    expect(screen.getByText(COPY.groupSizeInvalid)).toBeDefined();
  });

  it("shows the cost error when given", () => {
    render(
      <ProposeActivityOptionalFieldsView
        values={makeValues()}
        onChange={vi.fn()}
        costError={COPY.costInvalid}
      />,
    );
    expect(screen.getByText(COPY.costInvalid)).toBeDefined();
  });
});
