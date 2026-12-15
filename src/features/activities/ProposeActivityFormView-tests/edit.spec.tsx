import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  type ActivityProposalInput,
  TimeOfDaySlot,
  TimeOfDaySlotType,
  TransportationMode,
} from "@/lib/types/activity";
import { ProposeActivityFormView } from "../ProposeActivityFormView";
import { SCREEN_ACTIVITIES_COPY } from "../ScreenActivities.copy";

afterEach(cleanup);

const COPY = SCREEN_ACTIVITIES_COPY;

function makeProposalInput(
  overrides: Partial<ActivityProposalInput> = {},
): ActivityProposalInput {
  return {
    name: "Kayak Lake Union",
    description: "Rent kayaks at the south end.",
    estimatedDurationMinutes: 135,
    timeOfDaySlot: {
      type: TimeOfDaySlotType.MustOccurIn,
      slots: [TimeOfDaySlot.Afternoon],
    },
    groupSize: { min: 3, max: 7 },
    costPerPerson: 42,
    transportationRequired: TransportationMode.PublicTransit,
    ...overrides,
  };
}

/**
 * Submits the form itself: happy-dom's step validation wrongly rejects some
 * decimal costs (e.g. 42 against step 0.01), which a click would hit.
 */
function submitForm() {
  const form = screen
    .getByRole("button", { name: COPY.saveButton })
    .closest("form");
  if (form === null) throw new Error("form not found");
  fireEvent.submit(form);
}

function inputValue(label: string): string {
  const input = screen.getByLabelText(label);
  if (!(input instanceof HTMLInputElement)) throw new Error("not an input");
  return input.value;
}

describe("ProposeActivityFormView — edit mode", () => {
  it("shows the edit title", () => {
    render(
      <ProposeActivityFormView
        initialValues={makeProposalInput()}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByText(COPY.editFormTitle)).toBeDefined();
  });

  it("labels the submit button as saving changes", () => {
    render(
      <ProposeActivityFormView
        initialValues={makeProposalInput()}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: COPY.saveButton })).toBeDefined();
  });

  it("prefills the name", () => {
    render(
      <ProposeActivityFormView
        initialValues={makeProposalInput()}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(inputValue(COPY.nameLabel)).toBe("Kayak Lake Union");
  });

  it("prefills the duration", () => {
    render(
      <ProposeActivityFormView
        initialValues={makeProposalInput()}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(inputValue(COPY.durationLabel)).toBe("135");
  });

  it("submits the unchanged proposal as it was given", () => {
    const onSubmit = vi.fn();
    render(
      <ProposeActivityFormView
        initialValues={makeProposalInput()}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    submitForm();
    expect(onSubmit).toHaveBeenCalledWith(makeProposalInput());
  });

  it("drops a cleared description from the submitted proposal", () => {
    const onSubmit = vi.fn();
    render(
      <ProposeActivityFormView
        initialValues={makeProposalInput()}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText(COPY.descriptionLabel), {
      target: { value: "" },
    });
    submitForm();
    expect(onSubmit).toHaveBeenCalledWith(
      makeProposalInput({ description: undefined }),
    );
  });
});

describe("ProposeActivityFormView — submit error", () => {
  it("shows the submit error when given", () => {
    render(
      <ProposeActivityFormView
        submitError="Saving failed for this test"
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("alert").textContent).toBe(
      "Saving failed for this test",
    );
  });

  it("scrolls the submit error into view", () => {
    const scrollIntoView = vi
      .spyOn(HTMLElement.prototype, "scrollIntoView")
      .mockImplementation(vi.fn());
    render(
      <ProposeActivityFormView
        submitError="Saving failed for this test"
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(scrollIntoView.mock.contexts).toEqual([screen.getByRole("alert")]);
    scrollIntoView.mockRestore();
  });

  it("shows no alert without a submit error", () => {
    render(<ProposeActivityFormView onSubmit={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
