import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Avatar, AvatarFallback } from "./avatar";

describe("Avatar", () => {
  it("shows the initials fallback when there is no image", () => {
    render(
      <Avatar>
        <AvatarFallback>AR</AvatarFallback>
      </Avatar>,
    );
    expect(screen.getByText("AR")).toBeDefined();
  });

  it("marks the small size on the root", () => {
    const { container } = render(
      <Avatar size="sm">
        <AvatarFallback>AR</AvatarFallback>
      </Avatar>,
    );
    expect(
      container.querySelector('[data-slot="avatar"]')?.getAttribute("data-size"),
    ).toBe("sm");
  });
});
