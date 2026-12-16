"use client";

import { Button } from "@/components/ui/button";
import type { ActivityPin } from "@/lib/types/activity";
import type { InterestVote } from "@/lib/types/interest-vote";
import { TripRole } from "@/lib/types/trip";
import { ACTIVITIES_TRIP_PAGE_COPY } from "./ActivitiesTripPageView.copy";
import {
  type ActivityProposal,
  ActivityProposalCardView,
} from "./ActivityProposalCardView";

export type {
  ActivityProposal,
  ActivityProposalCounts,
  ActivityProposalVoterNames,
} from "./ActivityProposalCardView";

const COPY = ACTIVITIES_TRIP_PAGE_COPY;

export interface ActivitiesTripPageViewProps {
  proposals: ActivityProposal[];
  isLoading: boolean;
  isError: boolean;
  role?: TripRole;
  onVote: (proposalId: string, vote: InterestVote) => void;
  /** Proposals whose last vote failed to save; each shows its own error. */
  failedVoteIds?: string[];
  /** Name of the activity just proposed, confirmed next to the button. */
  proposedName?: string;
  /** Shows the propose button when given. */
  onPropose?: () => void;
  /** Shows an edit button on proposals the viewer can edit when given. */
  onEdit?: (proposalId: string) => void;
  /** Shows the pin menu to Planners when given. */
  onPinChange?: (proposalId: string, pin: ActivityPin) => void;
  /** Proposals whose pin is saving; their pin menu is disabled. */
  pendingPinIds?: string[];
  /** Proposals whose last pin change failed; each shows its own error. */
  failedPinIds?: string[];
}

export function ActivitiesTripPageView({
  failedPinIds = [],
  failedVoteIds = [],
  isError,
  isLoading,
  onEdit,
  onPinChange,
  onPropose,
  onVote,
  pendingPinIds = [],
  proposals,
  proposedName,
  role,
}: ActivitiesTripPageViewProps) {
  const isPlanner = role === TripRole.Planner;

  return (
    <div className="flex flex-col gap-4 p-4 wrap-anywhere">
      {!isLoading && !isError && onPropose !== undefined && (
        <div>
          <Button type="button" onClick={onPropose}>
            {COPY.proposeButton}
          </Button>
          <div role="status">
            {proposedName !== undefined && (
              <p className="pt-2 text-sm">
                {COPY.proposedConfirmation(proposedName)}
              </p>
            )}
          </div>
        </div>
      )}
      {isLoading && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {COPY.loadingText}
        </p>
      )}
      {!isLoading && isError && (
        <p className="text-sm text-red-500 dark:text-red-400">
          {COPY.errorText}
        </p>
      )}
      {!isLoading && !isError && proposals.length === 0 && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {COPY.emptyText}
        </p>
      )}
      {!isLoading && !isError && proposals.length > 0 && (
        <>
          <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            {COPY.heading}
          </h2>
          <ul
            data-testid="activities-trip-list"
            className="flex flex-col gap-3"
          >
            {proposals.map((proposal) => (
              <ActivityProposalCardView
                key={proposal.proposalId}
                proposal={proposal}
                isPlanner={isPlanner}
                onVote={onVote}
                voteFailed={failedVoteIds.includes(proposal.proposalId)}
                pinPending={pendingPinIds.includes(proposal.proposalId)}
                pinFailed={failedPinIds.includes(proposal.proposalId)}
                {...(onEdit !== undefined ? { onEdit } : {})}
                {...(isPlanner && onPinChange !== undefined
                  ? { onPinChange }
                  : {})}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
