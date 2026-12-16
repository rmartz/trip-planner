"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { TransportDirection } from "@/lib/types/transportation";
import { LeaveSeatConfirmView } from "./LeaveSeatConfirmView";
import { TRANSPORT_GUEST_OVERVIEW_COPY } from "./TransportGuestOverviewView.copy";

const COPY = TRANSPORT_GUEST_OVERVIEW_COPY;

export type TransportSeatOfferStatus = "pending" | "riding";

export interface TransportSeatOffer {
  driverName: string;
  driverUid: string;
  routeName: string;
  seatsLeft: number;
  status: TransportSeatOfferStatus;
}

export interface TransportGuestDirectionSummary {
  direction: TransportDirection;
  offers: TransportSeatOffer[];
}

export interface TransportGuestOverviewViewProps {
  directions: TransportGuestDirectionSummary[];
  onClaimSeat: (direction: TransportDirection, driverUid: string) => void;
  /** Declines a pending offer, or leaves the car the member rides in. */
  onDeclineSeat: (direction: TransportDirection, driverUid: string) => void;
}

interface SeatOfferCardProps {
  confirmingLeave: boolean;
  direction: TransportDirection;
  offer: TransportSeatOffer;
  onCancelLeave: () => void;
  onClaimSeat: (direction: TransportDirection, driverUid: string) => void;
  onDeclineSeat: (direction: TransportDirection, driverUid: string) => void;
  onStartLeave: () => void;
}

function seatOfferKey(direction: TransportDirection, driverUid: string) {
  return `${direction}/${driverUid}`;
}

function SeatOfferCard({
  confirmingLeave,
  direction,
  offer,
  onCancelLeave,
  onClaimSeat,
  onDeclineSeat,
  onStartLeave,
}: SeatOfferCardProps) {
  const isRiding = offer.status === "riding";
  return (
    <li
      data-testid="transport-seat-offer-card"
      className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
    >
      <p className="text-sm font-medium">
        {COPY.offerFrom(offer.driverName, offer.routeName)}
      </p>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        {isRiding ? COPY.ridingLabel : COPY.seatsLeft(offer.seatsLeft)}
      </p>
      <div className="flex gap-2">
        {!isRiding && (
          <Button
            type="button"
            size="sm"
            disabled={offer.seatsLeft === 0}
            aria-label={COPY.claimSeatAriaLabel(offer.driverName)}
            onClick={() => {
              onClaimSeat(direction, offer.driverUid);
            }}
          >
            {COPY.claimSeatButton}
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-label={
            isRiding
              ? COPY.leaveAriaLabel(offer.driverName)
              : COPY.declineAriaLabel(offer.driverName)
          }
          onClick={() => {
            if (isRiding) {
              onStartLeave();
            } else {
              onDeclineSeat(direction, offer.driverUid);
            }
          }}
        >
          {isRiding ? COPY.leaveButton : COPY.declineButton}
        </Button>
      </div>
      {confirmingLeave && (
        <LeaveSeatConfirmView
          driverName={offer.driverName}
          onCancel={onCancelLeave}
          onConfirm={() => {
            onCancelLeave();
            onDeclineSeat(direction, offer.driverUid);
          }}
        />
      )}
    </li>
  );
}

export function TransportGuestOverviewView({
  directions,
  onClaimSeat,
  onDeclineSeat,
}: TransportGuestOverviewViewProps) {
  const [confirmingKey, setConfirmingKey] = useState<string | undefined>();
  // A confirmation only makes sense while the member still rides in that
  // car; drop it if a save or refetch changed the offer.
  const confirmingStillRiding = directions.some(({ direction, offers }) =>
    offers.some(
      (offer) =>
        seatOfferKey(direction, offer.driverUid) === confirmingKey &&
        offer.status === "riding",
    ),
  );
  if (confirmingKey !== undefined && !confirmingStillRiding) {
    setConfirmingKey(undefined);
  }
  return (
    <div className="flex flex-col gap-4 p-4">
      <header className="flex flex-col gap-0.5">
        <h2 className="text-lg font-semibold">{COPY.heading}</h2>
        <p className="text-xs text-muted-foreground">{COPY.headingSubtext}</p>
      </header>
      {directions.map(({ direction, offers }) => (
        <section
          key={direction}
          data-testid="transport-guest-direction-section"
          className="flex flex-col gap-3"
        >
          <h3 className="text-sm font-semibold">
            {COPY.directionHeadings[direction]}
          </h3>
          {offers.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {COPY.emptyOffersText}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {offers.map((offer) => (
                <SeatOfferCard
                  key={offer.driverUid}
                  confirmingLeave={
                    confirmingStillRiding &&
                    confirmingKey === seatOfferKey(direction, offer.driverUid)
                  }
                  direction={direction}
                  offer={offer}
                  onCancelLeave={() => {
                    setConfirmingKey(undefined);
                  }}
                  onClaimSeat={onClaimSeat}
                  onDeclineSeat={onDeclineSeat}
                  onStartLeave={() => {
                    setConfirmingKey(seatOfferKey(direction, offer.driverUid));
                  }}
                />
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
