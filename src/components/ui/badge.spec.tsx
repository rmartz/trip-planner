import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge } from "./badge";

describe("Badge", () => {
  it("defaults to the outline variant", () => {
    render(<Badge>Outline</Badge>);
    expect(screen.getByText("Outline").className).toContain("border-border");
  });

  it("renders the warning variant with the warning fill", () => {
    render(<Badge variant="warning">Warn</Badge>);
    expect(screen.getByText("Warn").className).toContain("bg-warning");
  });

  it("renders the solid variant with the primary fill", () => {
    render(<Badge variant="solid">Solid</Badge>);
    expect(screen.getByText("Solid").className).toContain("bg-primary");
  });
});
