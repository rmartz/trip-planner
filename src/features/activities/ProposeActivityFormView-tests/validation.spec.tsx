import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ProposeActivityFormView } from "../ProposeActivityFormView";
import { SCREEN_ACTIVITIES_COPY } from "../ScreenActivities.copy";

afterEach(cleanup);

const COPY = SCREEN_ACTIVITIES_COPY;

/** Fills the required fields, sets `fields` by label, and submits the form. */
function submitWith(fields: Record<string, string>) {
  fireEvent.change(screen.getByLabelText(COPY.nameLabel), {
    target: { value: "Gas Works picnic" },
  });
  for (const [label, value] of Object.entries(fields)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  const form = screen
    .getByRole("button", { name: COPY.submitButton })
    .closest("form");
  if (form === null) throw new Error("form not found");
  fireEvent.submit(form);
}

describe("ProposeActivityFormView — validation", () => {
  it("rejects a fractional duration", () => {
    const onSubmit = vi.fn();
    render(<ProposeActivityFormView onSubmit={onSubmit} onCancel={vi.fn()} />);
    submitWith({ [COPY.durationLabel]: "90.5" });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("explains a fractional duration", () => {
    render(<ProposeActivityFormView onSubmit={vi.fn()} onCancel={vi.fn()} />);
    submitWith({ [COPY.durationLabel]: "90.5" });
    expect(screen.getByText(COPY.durationRequired)).toBeDefined();
  });

  it("rejects a minimum group size above the maximum", () => {
    const onSubmit = vi.fn();
    render(<ProposeActivityFormView onSubmit={onSubmit} onCancel={vi.fn()} />);
    submitWith({
      [COPY.groupSizeMinLabel]: "8",
      [COPY.groupSizeMaxLabel]: "3",
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("explains an invalid group size", () => {
    render(<ProposeActivityFormView onSubmit={vi.fn()} onCancel={vi.fn()} />);
    submitWith({ [COPY.groupSizeMinLabel]: "0" });
    expect(screen.getByText(COPY.groupSizeInvalid)).toBeDefined();
  });

  it("accepts a valid group size range", () => {
    const onSubmit = vi.fn();
    render(<ProposeActivityFormView onSubmit={onSubmit} onCancel={vi.fn()} />);
    submitWith({
      [COPY.groupSizeMinLabel]: "2",
      [COPY.groupSizeMaxLabel]: "5",
    });
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ groupSize: { min: 2, max: 5 } }),
    );
  });
});
