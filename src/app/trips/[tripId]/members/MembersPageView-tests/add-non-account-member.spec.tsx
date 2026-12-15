import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TripRole } from "@/lib/types/trip";
import { MEMBERS_PAGE_COPY } from "../MembersPageView.copy";
import { MembersPageView } from "../MembersPageView";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("MembersPageView — add non-account member form", () => {
  it("renders add member button for Planner", () => {
    render(
      <MembersPageView
        currentUserUid={undefined}
        stayRange={undefined}
        onSaveStay={vi.fn()}
        currentUserRole={TripRole.Planner}
        accountMembers={[]}
        nonAccountMembers={[]}
        isLoading={false}
        isError={false}
        onPromote={vi.fn()}
        onRemove={vi.fn()}
        onAddNonAccountMember={vi.fn()}
        inviteToken="tok-abc"
        isRegeneratingInvite={false}
        onRegenInvite={vi.fn()}
      />,
    );
    expect(screen.getByText(MEMBERS_PAGE_COPY.addMemberButton)).toBeDefined();
  });

  it("does not render add member button for Guest", () => {
    render(
      <MembersPageView
        currentUserUid={undefined}
        stayRange={undefined}
        onSaveStay={vi.fn()}
        currentUserRole={TripRole.Guest}
        accountMembers={[]}
        nonAccountMembers={[]}
        isLoading={false}
        isError={false}
        onPromote={vi.fn()}
        onRemove={vi.fn()}
        onAddNonAccountMember={vi.fn()}
        inviteToken="tok-abc"
        isRegeneratingInvite={false}
        onRegenInvite={vi.fn()}
      />,
    );
    expect(screen.queryByText(MEMBERS_PAGE_COPY.addMemberButton)).toBeNull();
  });

  it("calls onAddNonAccountMember with the entered name when form is submitted", () => {
    const onAdd = vi.fn();
    render(
      <MembersPageView
        currentUserUid={undefined}
        stayRange={undefined}
        onSaveStay={vi.fn()}
        currentUserRole={TripRole.Planner}
        accountMembers={[]}
        nonAccountMembers={[]}
        isLoading={false}
        isError={false}
        onPromote={vi.fn()}
        onRemove={vi.fn()}
        onAddNonAccountMember={onAdd}
        inviteToken="tok-abc"
        isRegeneratingInvite={false}
        onRegenInvite={vi.fn()}
      />,
    );

    const input = screen.getByPlaceholderText(
      MEMBERS_PAGE_COPY.addMemberPlaceholder,
    );
    fireEvent.change(input, { target: { value: "Charlie" } });
    fireEvent.click(screen.getByText(MEMBERS_PAGE_COPY.addMemberSubmit));

    expect(onAdd).toHaveBeenCalledWith("Charlie");
  });
});
