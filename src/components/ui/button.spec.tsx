import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "./button";

describe("Button", () => {
  it("uses the solid primary fill by default", () => {
    render(<Button>Create trip</Button>);
    expect(screen.getByRole("button").className).toContain("bg-primary");
  });

  it("renders the icon variant with the accent outline", () => {
    render(
      <Button variant="icon" size="icon-sm" aria-label="Add">
        +
      </Button>,
    );
    expect(screen.getByRole("button", { name: "Add" }).className).toContain(
      "border-accent-line",
    );
  });

  it("makes the icon variant 28px square at the default size", () => {
    render(
      <Button variant="icon" aria-label="Menu">
        =
      </Button>,
    );
    const className = screen.getByRole("button", { name: "Menu" }).className;
    expect(className).toContain("size-7");
  });

  it("renders the destructive variant as a solid rust fill", () => {
    render(<Button variant="destructive">Remove</Button>);
    expect(screen.getByRole("button").className).toContain("bg-destructive");
  });
});
