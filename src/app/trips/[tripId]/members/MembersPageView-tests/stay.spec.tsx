import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MEMBER_STAY_EDITOR_COPY } from "@/features/trips/MemberStayEditor.copy";
import { TripRole } from "@/lib/types/trip";
import type { TripMember } from "@/lib/types/trip";
import type { NonAccountMember } from "@/lib/types/non-account-member";
import { MembersPageView } from "../MembersPageView";

afterEach(cleanup);

const RANGE = { startDate: "2027-06-10", endDate: "2027-06-15" };

function makeTripMember(overrides: Partial<TripMember> = {}): TripMember {
  return {
    uid: "uid-1",
    tripId: "trip-1",
    role: TripRole.Guest,
    joinedAt: new Date("2027-01-01"),
    memberUids: [],
    displayName: "Jordan",
    ...overrides,
  };
}

function makeNonAccountMember(
  overrides: Partial<NonAccountMember> = {},
): NonAccountMember {
  return {
    nonAccountMemberId: "nam-1",
    tripId: "trip-1",
    name: "Riley",
    proxiedBy: "uid-1",
    proxiedByName: "Jordan",
    claimToken: "tok",
    claimedBy: undefined,
    ...overrides,
  };
}

function renderView(
  currentUserRole: TripRole,
  props: {
    accountMembers?: TripMember[];
    nonAccountMembers?: NonAccountMember[];
  },
) {
  render(
    <MembersPageView
      inviteToken="token"
      currentUserRole={currentUserRole}
      currentUserUid="uid-1"
      stayRange={RANGE}
      accountMembers={props.accountMembers ?? []}
      nonAccountMembers={props.nonAccountMembers ?? []}
      isLoading={false}
      isError={false}
      isRegeneratingInvite={false}
      onPromote={vi.fn()}
      onRemove={vi.fn()}
      onAddNonAccountMember={vi.fn()}
      onRegenInvite={vi.fn()}
      onSaveStay={vi.fn(() => Promise.resolve())}
    />,
  );
}

function editButtonsIn(name: string) {
  const row = screen.getByText(name).closest(".flex-col");
  return within(row as HTMLElement).queryAllByRole("button", {
    name: MEMBER_STAY_EDITOR_COPY.editDates,
  });
}

describe("MembersPageView — stay dates", () => {
  it("shows each member's stay", () => {
    renderView(TripRole.Guest, {
      accountMembers: [
        makeTripMember({
          arrivalDate: "2027-06-12",
          departureDate: "2027-06-14",
        }),
      ],
    });
    expect(
      screen.getByText(new RegExp(`${MEMBER_STAY_EDITOR_COPY.nights(2)}$`)),
    ).toBeDefined();
  });

  it("lets a member edit their own dates", () => {
    renderView(TripRole.Guest, { accountMembers: [makeTripMember()] });
    expect(editButtonsIn("Jordan")).toHaveLength(1);
  });

  it("does not let a Planner edit another account member's dates", () => {
    renderView(TripRole.Planner, {
      accountMembers: [makeTripMember({ uid: "uid-2", displayName: "Morgan" })],
    });
    expect(editButtonsIn("Morgan")).toHaveLength(0);
  });

  it("lets a Planner edit a non-account member's dates", () => {
    renderView(TripRole.Planner, {
      nonAccountMembers: [makeNonAccountMember()],
    });
    expect(editButtonsIn("Riley")).toHaveLength(1);
  });

  it("does not let a Guest edit a non-account member's dates", () => {
    renderView(TripRole.Guest, {
      nonAccountMembers: [makeNonAccountMember()],
    });
    expect(editButtonsIn("Riley")).toHaveLength(0);
  });
});
