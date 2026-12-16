import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CancelStayConfirmView } from "./CancelStayConfirmView";
import { CANCEL_STAY_CONFIRM_COPY } from "./CancelStayConfirmView.copy";

afterEach(cleanup);

describe("CancelStayConfirmView", () => {
  it("names the host in the body", () => {
    render(
      <CancelStayConfirmView
        hostName="Priya"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    expect(
      screen.getByText(CANCEL_STAY_CONFIRM_COPY.body("Priya")),
    ).toBeDefined();
  });

  it("moves focus to the cancel button when it opens", () => {
    render(
      <CancelStayConfirmView
        hostName="Priya"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    expect(document.activeElement?.textContent).toBe(
      CANCEL_STAY_CONFIRM_COPY.cancelButton,
    );
  });

  it("calls onConfirm from the confirm button", () => {
    const onConfirm = vi.fn();
    render(
      <CancelStayConfirmView
        hostName="Priya"
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: CANCEL_STAY_CONFIRM_COPY.confirmButton,
      }),
    );
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("calls onCancel from the cancel button", () => {
    const onCancel = vi.fn();
    render(
      <CancelStayConfirmView
        hostName="Priya"
        onCancel={onCancel}
        onConfirm={vi.fn()}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: CANCEL_STAY_CONFIRM_COPY.cancelButton,
      }),
    );
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
