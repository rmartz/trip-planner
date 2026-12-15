"use client";

import { AVAILABILITY_RESPONSES_COPY } from "./AvailabilityResponsesView.copy";

const COPY = AVAILABILITY_RESPONSES_COPY;

export interface AvailabilityResponsesViewProps {
  /** How many trip members have saved their availability. */
  respondedCount: number;
  /** Total number of trip members who can respond. */
  memberCount: number;
  /** Display names of members who have not responded yet, if known. */
  waitingOnNames: (string | undefined)[];
}

export function AvailabilityResponsesView({
  respondedCount,
  memberCount,
  waitingOnNames,
}: AvailabilityResponsesViewProps) {
  return (
    <div
      data-testid="availability-responses"
      className="text-sm text-zinc-600 dark:text-zinc-400"
    >
      <p>{COPY.respondedSummary(respondedCount, memberCount)}</p>
      {waitingOnNames.length === 0 ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {COPY.allResponded}
        </p>
      ) : (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {COPY.waitingOnPrefix}
          {waitingOnNames.map((name) => name ?? COPY.unnamedMember).join(", ")}
        </p>
      )}
    </div>
  );
}
