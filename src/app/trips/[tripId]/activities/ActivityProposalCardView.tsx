"use client";

import { Button } from "@/components/ui/button";
import { VoteRow } from "@/components/ui/VoteRow";
import { ACTIVITY_PIN_MENU_COPY, ActivityPinMenu } from "@/features/activities";
import type { ActivityPin } from "@/lib/types/activity";
import type { InterestVote } from "@/lib/types/interest-vote";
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
  /** A Planner's pin; shown to everyone. */
  pin: ActivityPin;
  /** The viewer proposed it or is a Planner. */
  canEdit?: boolean;
  /** No poll option backs it, so votes cannot be cast. */
  voteUnavailable?: boolean;
}

export interface ActivityProposalCardViewProps {
  proposal: ActivityProposal;
  isPlanner: boolean;
  onVote: (proposalId: string, vote: InterestVote) => void;
  voteFailed: boolean;
  pinPending: boolean;
  pinFailed: boolean;
  /** Shows an edit button when given and the viewer can edit. */
  onEdit?: (proposalId: string) => void;
  /** Shows the pin menu when given. */
  onPinChange?: (proposalId: string, pin: ActivityPin) => void;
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
  return (
    <div className="mt-1 rounded-md bg-zinc-50 px-3 py-2 dark:bg-zinc-900">
      <p className="mb-1 font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
        {COPY.byNameSubheader}
      </p>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        <VoterNameGroup label={COPY.yesCategoryLabel} names={voterNames.yes} />
        <VoterNameGroup
          label={COPY.maybeCategoryLabel}
          names={voterNames.maybe}
        />
        <VoterNameGroup label={COPY.noCategoryLabel} names={voterNames.no} />
      </div>
    </div>
  );
}

function pinTagText(pin: ActivityPin): string | undefined {
  if (!pin.pinned) return undefined;
  return pin.slot !== undefined
    ? ACTIVITY_PIN_MENU_COPY.pinnedToSlotTag(pin.slot)
    : ACTIVITY_PIN_MENU_COPY.pinnedTag;
}

/** One proposal on the activities page: details, votes, and Planner tools. */
export function ActivityProposalCardView({
  isPlanner,
  onEdit,
  onPinChange,
  onVote,
  pinFailed,
  pinPending,
  proposal,
  voteFailed,
}: ActivityProposalCardViewProps) {
  const pinTag = pinTagText(proposal.pin);

  return (
    <li
      data-testid="activity-proposal-card"
      className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
    >
      <div className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <span className="font-medium">{proposal.name}</span>
          <div className="flex shrink-0 gap-2">
            {onPinChange !== undefined && (
              <ActivityPinMenu
                activityName={proposal.name}
                pin={proposal.pin}
                disabled={pinPending}
                onChange={(pin) => {
                  onPinChange(proposal.proposalId, pin);
                }}
              />
            )}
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
        </div>
        {pinTag !== undefined && (
          <span
            data-testid="activity-pin-tag"
            className="w-fit rounded-full border px-2 py-0.5 text-xs font-medium"
          >
            {pinTag}
          </span>
        )}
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
      {voteFailed && (
        <p role="alert" className="text-sm text-destructive">
          {COPY.voteErrorText}
        </p>
      )}
      {pinFailed && (
        <p role="alert" className="text-sm text-destructive">
          {COPY.pinErrorText}
        </p>
      )}
      {isPlanner && hasVoters(proposal.voterNames) && (
        <PlannerByNameInset voterNames={proposal.voterNames} />
      )}
    </li>
  );
}
