import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Card, CardContent, CardTitle } from "./card";

describe("Card", () => {
  it("renders its title and content", () => {
    render(
      <Card>
        <CardTitle>Austin, TX</CardTitle>
        <CardContent>Five people are in.</CardContent>
      </Card>,
    );
    expect(screen.getByText("Austin, TX")).toBeDefined();
  });

  it("marks the small size on the root", () => {
    const { container } = render(<Card size="sm">Compact</Card>);
    expect(
      container.querySelector('[data-slot="card"]')?.getAttribute("data-size"),
    ).toBe("sm");
  });
});
