"use client";

import { Button } from "@/components/ui/button";
import { LodgingStatus } from "@/lib/types/lodging";
import { LODGING_STATUS_CARD_COPY } from "./LodgingStatusCardView.copy";
import { describeStatus } from "./lodging-status-labels";

const COPY = LODGING_STATUS_CARD_COPY;

export interface LodgingStatusSummaryViewProps {
  currentStatus: LodgingStatus | undefined;
  guestCount?: number;
  guestNames: string[];
  onEdit: () => void;
  sharingWithName?: string;
  spareBedCount?: number;
}

/** The status card's read-only view: the member's status and who is staying. */
export function LodgingStatusSummaryView({
  currentStatus,
  guestCount,
  guestNames,
  onEdit,
  sharingWithName,
  spareBedCount,
}: LodgingStatusSummaryViewProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="text-sm text-zinc-500 dark:text-zinc-400">
          {COPY.statusPrefix}
        </span>
        <span className="rounded-full bg-zinc-100 px-3 py-1 text-sm font-medium dark:bg-zinc-800">
          {describeStatus(
            currentStatus,
            guestCount,
            spareBedCount,
            sharingWithName,
          )}
        </span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="ml-auto"
          onClick={onEdit}
        >
          {COPY.edit}
        </Button>
      </div>
      {currentStatus === LodgingStatus.SecuredCapacity &&
        guestNames.length > 0 && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {COPY.guestsStaying(guestNames)}
          </p>
        )}
    </div>
  );
}
