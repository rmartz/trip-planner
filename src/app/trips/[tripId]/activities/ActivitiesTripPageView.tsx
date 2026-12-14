"use client";

import { Button } from "@/components/ui/button";
import { VoteRow } from "@/components/ui/VoteRow";
import type { InterestVote } from "@/lib/types/interest-vote";
import { TripRole } from "@/lib/types/trip";
import { ACTIVITIES_TRIP_PAGE_COPY } from "./ActivitiesTripPageView.copy";

const COPY = ACTIVITIES_TRIP_PAGE_COPY;

export interface ActivityProposalCounts {
  yes: number;
  maybe: number;
  no: number;
}

export interface ActivityProposalVoterNames {
  yes: string[];
  maybe: string[];
  no: string[];
}

export interface ActivityProposal {
  proposalId: string;
  name: string;
  description?: string;
  proposerName: string;
  counts: ActivityProposalCounts;
  timeHint?: string;
  userVote: InterestVote | undefined;
  voterNames?: ActivityProposalVoterNames;
  /** The viewer proposed it or is a Planner. */
  canEdit?: boolean;
  /** No poll option backs it, so votes cannot be cast. */
  voteUnavailable?: boolean;
}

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
}

interface VoterNameGroupProps {
  label: string;
  names: string[];
}

function VoterNameGroup({ label, names }: VoterNameGroupProps) {
  if (names.length === 0) {
    return null;
  }
  return (
    <span className="font-mono text-xs">
      <span className="font-medium">{label}</span> {names.join(", ")}
    </span>
  );
}

function hasVoters(
  voterNames: ActivityProposalVoterNames | undefined,
): voterNames is ActivityProposalVoterNames {
  return (
    voterNames !== undefined &&
    voterNames.yes.length + voterNames.maybe.length + voterNames.no.length > 0
  );
}

interface PlannerByNameInsetProps {
  voterNames: ActivityProposalVoterNames;
}

function PlannerByNameInset({ voterNames }: PlannerByNameInsetProps) {
  const yes = voterNames.yes;
  const maybe = voterNames.maybe;
  const no = voterNames.no;
  return (
    <div className="mt-1 rounded-md bg-zinc-50 px-3 py-2 dark:bg-zinc-900">
      <p className="mb-1 font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
        {COPY.byNameSubheader}
      </p>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        <VoterNameGroup label={COPY.yesCategoryLabel} names={yes} />
        <VoterNameGroup label={COPY.maybeCategoryLabel} names={maybe} />
        <VoterNameGroup label={COPY.noCategoryLabel} names={no} />
      </div>
    </div>
  );
}

export function ActivitiesTripPageView({
  failedVoteIds = [],
  isError,
  isLoading,
  onEdit,
  onPropose,
  onVote,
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
              <li
                key={proposal.proposalId}
                className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium">{proposal.name}</span>
                    {proposal.canEdit === true && onEdit !== undefined && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={COPY.editButtonLabel(proposal.name)}
                        onClick={() => {
                          onEdit(proposal.proposalId);
                        }}
                      >
                        {COPY.editButton}
                      </Button>
                    )}
                  </div>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {COPY.proposedByPrefix} {proposal.proposerName}
                  </span>
                  {proposal.description !== undefined && (
                    <p className="text-sm text-zinc-700 dark:text-zinc-300">
                      {proposal.description}
                    </p>
                  )}
                  {proposal.timeHint !== undefined && (
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {COPY.timeHintPrefix} {proposal.timeHint}
                    </span>
                  )}
                </div>
                {proposal.voteUnavailable === true ? (
                  <VoteRow
                    value={proposal.userVote}
                    counts={proposal.counts}
                    hideButtons={true}
                  />
                ) : (
                  <VoteRow
                    value={proposal.userVote}
                    counts={proposal.counts}
                    onChange={(vote) => {
                      onVote(proposal.proposalId, vote);
                    }}
                  />
                )}
                {failedVoteIds.includes(proposal.proposalId) && (
                  <p role="alert" className="text-sm text-destructive">
                    {COPY.voteErrorText}
                  </p>
                )}
                {isPlanner && hasVoters(proposal.voterNames) && (
                  <PlannerByNameInset voterNames={proposal.voterNames} />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
