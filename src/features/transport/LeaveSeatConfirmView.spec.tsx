import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LeaveSeatConfirmView } from "./LeaveSeatConfirmView";
import { LEAVE_SEAT_CONFIRM_COPY } from "./LeaveSeatConfirmView.copy";

describe("LeaveSeatConfirmView", () => {
  it("names the driver in the body", () => {
    render(
      <LeaveSeatConfirmView
        driverName="Priya"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    expect(
      screen.getByText(LEAVE_SEAT_CONFIRM_COPY.body("Priya")),
    ).toBeDefined();
  });

  it("moves focus to the keep button when it opens", () => {
    render(
      <LeaveSeatConfirmView
        driverName="Priya"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    expect(document.activeElement?.textContent).toBe(
      LEAVE_SEAT_CONFIRM_COPY.cancelButton,
    );
  });

  it("calls onConfirm from the confirm button", () => {
    const onConfirm = vi.fn();
    render(
      <LeaveSeatConfirmView
        driverName="Priya"
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: LEAVE_SEAT_CONFIRM_COPY.confirmButton,
      }),
    );
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("calls onCancel from the keep button", () => {
    const onCancel = vi.fn();
    render(
      <LeaveSeatConfirmView
        driverName="Priya"
        onCancel={onCancel}
        onConfirm={vi.fn()}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: LEAVE_SEAT_CONFIRM_COPY.cancelButton,
      }),
    );
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
