import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemberStayEditor } from "./MemberStayEditor";
import { MEMBER_STAY_EDITOR_COPY as COPY } from "./MemberStayEditor.copy";

afterEach(cleanup);

const RANGE = { startDate: "2027-06-10", endDate: "2027-06-15" };

function renderEditor(
  props: Partial<Parameters<typeof MemberStayEditor>[0]> = {},
) {
  const onSave = vi.fn(() => Promise.resolve());
  render(
    <MemberStayEditor
      memberId="m-1"
      range={RANGE}
      stay={{}}
      onSave={onSave}
      {...props}
    />,
  );
  return { onSave };
}

function openEditor() {
  fireEvent.click(screen.getByRole("button", { name: COPY.editDates }));
}

describe("MemberStayEditor", () => {
  it("summarizes a member with no dates as the whole trip", () => {
    renderEditor();
    expect(
      screen.getByText(`${COPY.wholeTrip} · ${COPY.nights(5)}`),
    ).toBeDefined();
  });

  it("shows the night count for a partial stay", () => {
    renderEditor({
      stay: { arrivalDate: "2027-06-11", departureDate: "2027-06-13" },
    });
    expect(screen.getByText(new RegExp(`${COPY.nights(2)}$`))).toBeDefined();
  });

  it("hides the edit button when the viewer cannot edit", () => {
    renderEditor();
    expect(screen.queryByRole("button", { name: COPY.editDates })).toBeNull();
  });

  it("saves the chosen dates", async () => {
    const { onSave } = renderEditor({ canEdit: true });
    openEditor();
    fireEvent.change(screen.getByLabelText(COPY.arrivalLabel), {
      target: { value: "2027-06-12" },
    });
    fireEvent.click(screen.getByRole("button", { name: COPY.save }));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({ arrivalDate: "2027-06-12" });
    });
  });

  it("treats a cleared date input as the trip boundary", async () => {
    const { onSave } = renderEditor({
      canEdit: true,
      stay: { arrivalDate: "2027-06-12", departureDate: "2027-06-14" },
    });
    openEditor();
    fireEvent.change(screen.getByLabelText(COPY.arrivalLabel), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: COPY.save }));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({ departureDate: "2027-06-14" });
    });
  });

  it("clears both dates with the whole-trip button", async () => {
    const { onSave } = renderEditor({
      canEdit: true,
      stay: { arrivalDate: "2027-06-12" },
    });
    openEditor();
    fireEvent.click(screen.getByRole("button", { name: COPY.wholeTrip }));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({});
    });
  });

  it("blocks a departure before the arrival", () => {
    const { onSave } = renderEditor({ canEdit: true });
    openEditor();
    fireEvent.change(screen.getByLabelText(COPY.arrivalLabel), {
      target: { value: "2027-06-14" },
    });
    fireEvent.change(screen.getByLabelText(COPY.departureLabel), {
      target: { value: "2027-06-12" },
    });
    fireEvent.click(screen.getByRole("button", { name: COPY.save }));
    expect(onSave).not.toHaveBeenCalled();
  });

  it("clears the date error once a date is changed", () => {
    renderEditor({ canEdit: true });
    openEditor();
    fireEvent.change(screen.getByLabelText(COPY.arrivalLabel), {
      target: { value: "2027-06-14" },
    });
    fireEvent.change(screen.getByLabelText(COPY.departureLabel), {
      target: { value: "2027-06-12" },
    });
    fireEvent.click(screen.getByRole("button", { name: COPY.save }));
    fireEvent.change(screen.getByLabelText(COPY.departureLabel), {
      target: { value: "2027-06-15" },
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows an error when the save fails", async () => {
    renderEditor({
      canEdit: true,
      onSave: vi.fn(() => Promise.reject(new Error("nope"))),
    });
    openEditor();
    fireEvent.click(screen.getByRole("button", { name: COPY.save }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      COPY.saveFailed,
    );
  });
});
