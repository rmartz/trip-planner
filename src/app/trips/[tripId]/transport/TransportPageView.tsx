"use client";

import type { ReactNode } from "react";
import {
  type TransportGuestDirectionSummary,
  TransportGuestOverviewView,
  type TransportPlannerDirectionSummary,
  TransportPlannerOverviewView,
  TransportStatusCardView,
} from "@/features/transport";
import type { OwnTransportStatusInput } from "@/lib/trips/transport";
import type {
  TransportationEntry,
  TransportDirection,
} from "@/lib/types/transportation";
import { TRANSPORT_PAGE_COPY } from "./copy";

export interface TransportPageDirection {
  direction: TransportDirection;
  /** The driver's seat-offer picker, shown while offering seats. */
  driverPicker?: ReactNode;
  entry?: TransportationEntry;
  ridingWithName?: string;
  /** The member's unclaimed seats, while they offer seats. */
  spareSeatCount?: number;
}

export interface TransportPageViewProps {
  actionError?: string;
  directions: TransportPageDirection[];
  guestDirections: TransportGuestDirectionSummary[];
  onRespondToSeat: (
    direction: TransportDirection,
    driverUid: string,
    accept: boolean,
  ) => void;
  onSaveOwnStatus: (
    direction: TransportDirection,
    input: OwnTransportStatusInput,
  ) => Promise<void>;
  onToggleMemberSortedOwn: (
    direction: TransportDirection,
    memberId: string,
    sorted: boolean,
  ) => void;
  /** Present for Planners, who see demand and supply for the whole trip. */
  plannerDirections?: TransportPlannerDirectionSummary[];
}

export function TransportPageView({
  actionError,
  directions,
  guestDirections,
  onRespondToSeat,
  onSaveOwnStatus,
  onToggleMemberSortedOwn,
  plannerDirections,
}: TransportPageViewProps) {
  const hasOffers = guestDirections.some(
    (summary) => summary.offers.length > 0,
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 px-4 pt-4">
        {directions.map(
          ({
            direction,
            driverPicker,
            entry,
            ridingWithName,
            spareSeatCount,
          }) => (
            <div key={direction} className="flex flex-col gap-3">
              <TransportStatusCardView
                currentStatus={entry?.status}
                direction={direction}
                onSave={(input) => onSaveOwnStatus(direction, input)}
                ridingWithName={ridingWithName}
                routeName={entry?.routeName}
                seatCount={entry?.seatCount}
                spareSeatCount={spareSeatCount}
              />
              {driverPicker !== undefined && (
                <section className="rounded-lg border border-zinc-200 dark:border-zinc-800">
                  <h3 className="border-b border-zinc-200 px-4 py-3 text-base font-semibold dark:border-zinc-800">
                    {TRANSPORT_PAGE_COPY.driverPickerHeading}
                  </h3>
                  {driverPicker}
                </section>
              )}
            </div>
          ),
        )}
        {actionError !== undefined && (
          <p role="alert" className="text-sm text-destructive">
            {TRANSPORT_PAGE_COPY.actionFailed(actionError)}
          </p>
        )}
      </div>
      {plannerDirections !== undefined && (
        <TransportPlannerOverviewView
          directions={plannerDirections}
          onToggleMemberSortedOwn={onToggleMemberSortedOwn}
        />
      )}
      {/* Planners can need a ride too: they see their offers once they have any. */}
      {(plannerDirections === undefined || hasOffers) && (
        <TransportGuestOverviewView
          directions={guestDirections}
          onClaimSeat={(direction, driverUid) => {
            onRespondToSeat(direction, driverUid, true);
          }}
          onDeclineSeat={(direction, driverUid) => {
            onRespondToSeat(direction, driverUid, false);
          }}
        />
      )}
    </div>
  );
}
