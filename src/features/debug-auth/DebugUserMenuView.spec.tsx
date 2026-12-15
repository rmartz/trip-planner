import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TEST_CAST, TEST_PROFILES } from "@/lib/debug-auth/test-profiles";
import { DEBUG_USER_MENU_COPY } from "./DebugUserMenuView.copy";
import { DebugUserMenuView } from "./DebugUserMenuView";

const { alex, jordan } = TEST_CAST;

afterEach(cleanup);

describe("DebugUserMenuView trigger", () => {
  it("names the current test user", () => {
    render(
      <DebugUserMenuView
        profiles={TEST_PROFILES}
        currentUser={alex}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByRole("button").textContent).toBe(
      DEBUG_USER_MENU_COPY.viewingAs(alex.displayName),
    );
  });

  it("shows the email of a user outside the cast", () => {
    render(
      <DebugUserMenuView
        profiles={TEST_PROFILES}
        currentUser={{ uid: "real-uid", email: "someone@example.com" }}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByRole("button").textContent).toBe(
      DEBUG_USER_MENU_COPY.viewingAs("someone@example.com"),
    );
  });

  it("says when nobody is signed in", () => {
    render(<DebugUserMenuView profiles={TEST_PROFILES} onSelect={vi.fn()} />);
    expect(screen.getByRole("button").textContent).toBe(
      DEBUG_USER_MENU_COPY.signedOut,
    );
  });

  it("is disabled and names the target while switching", () => {
    render(
      <DebugUserMenuView
        profiles={TEST_PROFILES}
        currentUser={alex}
        pendingUid={jordan.uid}
        onSelect={vi.fn()}
      />,
    );
    const trigger = screen.getByRole("button", {
      name: DEBUG_USER_MENU_COPY.switchingTo(jordan.displayName),
    });
    expect(trigger.hasAttribute("disabled")).toBe(true);
  });
});

describe("DebugUserMenuView menu", () => {
  it("lists every test user and checks the current one", async () => {
    render(
      <DebugUserMenuView
        profiles={TEST_PROFILES}
        currentUser={alex}
        onSelect={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button"));
    const items = await screen.findAllByRole("menuitemradio");
    expect(
      items.map((item) => [
        item.textContent,
        item.getAttribute("aria-checked"),
      ]),
    ).toEqual(
      TEST_PROFILES.map(({ displayName, role, uid }) => [
        `${displayName}${DEBUG_USER_MENU_COPY.roles[role]}`,
        String(uid === alex.uid),
      ]),
    );
  });

  it("selects a test user in one click", async () => {
    const onSelect = vi.fn();
    render(
      <DebugUserMenuView
        profiles={TEST_PROFILES}
        currentUser={alex}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(
      await screen.findByRole("menuitemradio", {
        name: new RegExp(jordan.displayName),
      }),
    );
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(jordan.uid);
  });
});

describe("DebugUserMenuView error", () => {
  it("announces a failed switch", () => {
    render(
      <DebugUserMenuView
        profiles={TEST_PROFILES}
        error="boom"
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByRole("alert").textContent).toBe(
      `${DEBUG_USER_MENU_COPY.errorPrefix}boom`,
    );
  });
});
