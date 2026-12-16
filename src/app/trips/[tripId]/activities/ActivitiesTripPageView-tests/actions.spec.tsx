import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { VOTE_ROW_COPY } from "@/components/ui/VoteRow.copy";
import { InterestVote } from "@/lib/types/interest-vote";
import { TripRole } from "@/lib/types/trip";
import {
  ActivitiesTripPageView,
  type ActivityProposal,
} from "../ActivitiesTripPageView";
import { ACTIVITIES_TRIP_PAGE_COPY } from "../ActivitiesTripPageView.copy";

afterEach(cleanup);

const COPY = ACTIVITIES_TRIP_PAGE_COPY;

function makeProposal(
  overrides: Partial<ActivityProposal> = {},
): ActivityProposal {
  return {
    proposalId: "prop-7",
    name: "Ferry to Bainbridge",
    proposerName: "Morgan",
    counts: { yes: 3, maybe: 1, no: 2 },
    userVote: undefined,
    pin: { pinned: false },
    ...overrides,
  };
}

describe("ActivitiesTripPageView — propose", () => {
  it("shows the propose button when onPropose is given", () => {
    render(
      <ActivitiesTripPageView
        proposals={[]}
        isLoading={false}
        isError={false}
        onVote={vi.fn()}
        onPropose={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: COPY.proposeButton }),
    ).toBeDefined();
  });

  it("hides the propose button without onPropose", () => {
    render(
      <ActivitiesTripPageView
        proposals={[]}
        isLoading={false}
        isError={false}
        onVote={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole("button", { name: COPY.proposeButton }),
    ).toBeNull();
  });

  it("calls onPropose when the propose button is clicked", () => {
    const onPropose = vi.fn();
    render(
      <ActivitiesTripPageView
        proposals={[]}
        isLoading={false}
        isError={false}
        onVote={vi.fn()}
        onPropose={onPropose}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: COPY.proposeButton }));
    expect(onPropose).toHaveBeenCalledTimes(1);
  });

  it("hides the propose button while loading", () => {
    render(
      <ActivitiesTripPageView
        proposals={[]}
        isLoading={true}
        isError={false}
        onVote={vi.fn()}
        onPropose={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole("button", { name: COPY.proposeButton }),
    ).toBeNull();
  });
});

describe("ActivitiesTripPageView — edit", () => {
  it("shows an edit button on a proposal the viewer can edit", () => {
    render(
      <ActivitiesTripPageView
        proposals={[makeProposal({ canEdit: true })]}
        isLoading={false}
        isError={false}
        onVote={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", {
        name: COPY.editButtonLabel("Ferry to Bainbridge"),
      }),
    ).toBeDefined();
  });

  it("hides the edit button on a proposal the viewer cannot edit", () => {
    render(
      <ActivitiesTripPageView
        proposals={[makeProposal()]}
        isLoading={false}
        isError={false}
        onVote={vi.fn()}
        onEdit={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole("button", {
        name: COPY.editButtonLabel("Ferry to Bainbridge"),
      }),
    ).toBeNull();
  });

  it("calls onEdit with the proposal id", () => {
    const onEdit = vi.fn();
    render(
      <ActivitiesTripPageView
        proposals={[makeProposal({ canEdit: true })]}
        isLoading={false}
        isError={false}
        onVote={vi.fn()}
        onEdit={onEdit}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: COPY.editButtonLabel("Ferry to Bainbridge"),
      }),
    );
    expect(onEdit).toHaveBeenCalledWith("prop-7");
  });
});

describe("ActivitiesTripPageView — voting", () => {
  it("calls onVote with the proposal id and vote for a planner", () => {
    const onVote = vi.fn();
    render(
      <ActivitiesTripPageView
        proposals={[makeProposal()]}
        isLoading={false}
        isError={false}
        role={TripRole.Planner}
        onVote={onVote}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: VOTE_ROW_COPY.maybeLabel }),
    );
    expect(onVote).toHaveBeenCalledWith("prop-7", InterestVote.Maybe);
  });

  it("hides vote buttons when voting is unavailable", () => {
    render(
      <ActivitiesTripPageView
        proposals={[makeProposal({ voteUnavailable: true })]}
        isLoading={false}
        isError={false}
        onVote={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole("button", { name: VOTE_ROW_COPY.yesLabel }),
    ).toBeNull();
  });

  it("hides the planner breakdown when nobody has voted", () => {
    render(
      <ActivitiesTripPageView
        proposals={[
          makeProposal({ voterNames: { yes: [], maybe: [], no: [] } }),
        ]}
        isLoading={false}
        isError={false}
        role={TripRole.Planner}
        onVote={vi.fn()}
      />,
    );
    expect(screen.queryByText(COPY.byNameSubheader)).toBeNull();
  });
});

describe("ActivitiesTripPageView — failed vote", () => {
  it("shows the error inside the card whose vote failed", () => {
    render(
      <ActivitiesTripPageView
        proposals={[
          makeProposal({ proposalId: "prop-1", name: "Hiking" }),
          makeProposal({ proposalId: "prop-2", name: "Kayaking" }),
        ]}
        isLoading={false}
        isError={false}
        onVote={vi.fn()}
        failedVoteIds={["prop-2"]}
      />,
    );
    expect(screen.getByRole("alert").closest("li")?.textContent).toContain(
      "Kayaking",
    );
  });

  it("shows no error when no vote failed", () => {
    render(
      <ActivitiesTripPageView
        proposals={[makeProposal()]}
        isLoading={false}
        isError={false}
        onVote={vi.fn()}
      />,
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("ActivitiesTripPageView — proposed confirmation", () => {
  it("confirms the activity just proposed", () => {
    render(
      <ActivitiesTripPageView
        proposals={[makeProposal()]}
        isLoading={false}
        isError={false}
        onVote={vi.fn()}
        onPropose={vi.fn()}
        proposedName="Ferry to Bainbridge"
      />,
    );
    expect(screen.getByRole("status").textContent).toBe(
      COPY.proposedConfirmation("Ferry to Bainbridge"),
    );
  });
});
