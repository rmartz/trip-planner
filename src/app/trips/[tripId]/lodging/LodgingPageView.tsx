"use client";

import type { ReactNode } from "react";
import {
  LodgingGuestOverviewView,
  type LodgingGuestStopSummary,
  LodgingPlannerOverviewView,
  LodgingStatusCardView,
  type LodgingStopSummary,
} from "@/features/lodging";
import type { OwnLodgingStatusInput } from "@/lib/trips/lodging";
import type { LodgingStatus } from "@/lib/types/lodging";
import type { Stop } from "@/lib/types/trip";
import { LODGING_PAGE_COPY } from "./copy";

export interface LodgingPageViewProps {
  actionError?: string;
  currentStatus: LodgingStatus | undefined;
  guestCount?: number;
  /** Who is staying with the member, while they are hosting. */
  guestNames?: string[];
  guestSummary: LodgingGuestStopSummary;
  /** The host's guest picker, shown while the member is hosting. */
  hostPicker?: ReactNode;
  /** The host's pending invitations: invitees who still need a place. */
  invitedNames?: string[];
  onRespondToOffer: (hostUid: string, accept: boolean) => void;
  onSaveOwnStatus: (input: OwnLodgingStatusInput) => Promise<void>;
  onToggleMemberSortedOwn: (memberId: string, sorted: boolean) => void;
  onToggleSortedOwn: (sorted: boolean) => void;
  /** Present for Planners, who see demand and supply for the whole trip. */
  plannerSummary?: LodgingStopSummary;
  sharingWithName?: string;
  spareBedCount?: number;
  stop: Stop;
}

export function LodgingPageView({
  actionError,
  currentStatus,
  guestCount,
  guestNames,
  guestSummary,
  hostPicker,
  invitedNames,
  onRespondToOffer,
  onSaveOwnStatus,
  onToggleMemberSortedOwn,
  onToggleSortedOwn,
  plannerSummary,
  sharingWithName,
  spareBedCount,
  stop,
}: LodgingPageViewProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 px-4 pt-4">
        <LodgingStatusCardView
          currentStatus={currentStatus}
          guestCount={guestCount}
          guestNames={guestNames}
          invitedNames={invitedNames}
          onSave={onSaveOwnStatus}
          sharingWithName={sharingWithName}
          spareBedCount={spareBedCount}
          stop={stop}
        />
        {actionError !== undefined && (
          <p role="alert" className="text-sm text-destructive">
            {LODGING_PAGE_COPY.actionFailed(actionError)}
          </p>
        )}
        {hostPicker !== undefined && (
          <section className="rounded-lg border border-zinc-200 dark:border-zinc-800">
            <h2 className="border-b border-zinc-200 px-4 py-3 text-base font-semibold dark:border-zinc-800">
              {LODGING_PAGE_COPY.hostPickerHeading}
            </h2>
            {hostPicker}
          </section>
        )}
      </div>
      {plannerSummary !== undefined && (
        <LodgingPlannerOverviewView
          stops={[plannerSummary]}
          onToggleMemberSortedOwn={(_stopId, memberId, sorted) => {
            onToggleMemberSortedOwn(memberId, sorted);
          }}
        />
      )}
      {/* Planners can need a place too: they see their own offers once invited. */}
      {(plannerSummary === undefined || guestSummary.offers.length > 0) && (
        <LodgingGuestOverviewView
          stops={[guestSummary]}
          onAcceptOffer={(_stopId, offerId) => {
            onRespondToOffer(offerId, true);
          }}
          onDeclineOffer={(_stopId, offerId) => {
            onRespondToOffer(offerId, false);
          }}
          onToggleSortedOwn={(_stopId, sorted) => {
            onToggleSortedOwn(sorted);
          }}
        />
      )}
    </div>
  );
}
