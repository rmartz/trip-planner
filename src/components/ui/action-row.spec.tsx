import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ActionRow } from "./action-row";

describe("ActionRow", () => {
  it("renders the primary action after the secondary actions", () => {
    render(
      <ActionRow primary={<button type="button">Primary</button>}>
        <button type="button">Cancel</button>
      </ActionRow>,
    );
    const labels = screen.getAllByRole("button").map((b) => b.textContent);
    expect(labels).toEqual(["Cancel", "Primary"]);
  });

  it("renders the primary action alone when there are no secondary actions", () => {
    render(<ActionRow primary={<button type="button">Primary</button>} />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });
});
