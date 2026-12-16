"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  MAX_ROUTE_NAME_LENGTH,
  MAX_TRANSPORT_SEAT_COUNT,
  type OwnTransportStatusInput,
  SELF_TRANSPORT_STATUSES,
  type SelfTransportStatus,
} from "@/lib/trips/transport";
import {
  TransportationStatus,
  type TransportDirection,
} from "@/lib/types/transportation";
import { TRANSPORT_STATUS_CARD_COPY } from "./TransportStatusCardView.copy";

const COPY = TRANSPORT_STATUS_CARD_COPY;

const OPTION_LABELS: Record<SelfTransportStatus, string> = {
  [TransportationStatus.Driving]: COPY.drivingLabel,
  [TransportationStatus.DrivingWithSeats]: COPY.drivingWithSeatsLabel,
  [TransportationStatus.FlyingOrOther]: COPY.flyingOrOtherLabel,
  [TransportationStatus.NeedTransportation]: COPY.needTransportationLabel,
};

export interface TransportStatusCardViewProps {
  currentStatus: TransportationStatus | undefined;
  direction: TransportDirection;
  onSave: (input: OwnTransportStatusInput) => Promise<void>;
  /** The driver's name, when `currentStatus` is `RidingWith`. */
  ridingWithName?: string;
  routeName?: string;
  /** Seats offered, when `currentStatus` is `DrivingWithSeats`. */
  seatCount?: number;
  /** Offered seats no rider has claimed yet; defaults to `seatCount`. */
  spareSeatCount?: number;
}

function describeStatus(
  status: TransportationStatus | undefined,
  seatCount: number | undefined,
  spareSeatCount: number | undefined,
  ridingWithName: string | undefined,
): string {
  if (status === undefined) return COPY.noStatus;
  if (status === TransportationStatus.RidingWith) {
    return COPY.ridingWithLabel(ridingWithName ?? "");
  }
  if (status === TransportationStatus.DrivingWithSeats) {
    return COPY.offeringSummary(
      seatCount ?? 0,
      spareSeatCount ?? seatCount ?? 0,
    );
  }
  return OPTION_LABELS[status];
}

function isSelfStatus(
  status: TransportationStatus | undefined,
): status is SelfTransportStatus {
  return SELF_TRANSPORT_STATUSES.some((option) => option === status);
}

export function TransportStatusCardView({
  currentStatus,
  direction,
  onSave,
  ridingWithName,
  routeName,
  seatCount,
  spareSeatCount,
}: TransportStatusCardViewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftStatus, setDraftStatus] = useState<SelfTransportStatus>();
  const [draftSeatCount, setDraftSeatCount] = useState("");
  const [draftRoute, setDraftRoute] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();

  const heading = COPY.directionHeadings[direction];
  const showForm = currentStatus === undefined || isEditing;
  const parsedSeatCount = Number(draftSeatCount);
  const isOffering = draftStatus === TransportationStatus.DrivingWithSeats;
  const isDriving = isOffering || draftStatus === TransportationStatus.Driving;
  const canSave =
    draftStatus !== undefined &&
    !isSaving &&
    (!isOffering ||
      (Number.isInteger(parsedSeatCount) &&
        parsedSeatCount >= 1 &&
        parsedSeatCount <= MAX_TRANSPORT_SEAT_COUNT));

  function startEditing() {
    setDraftStatus(isSelfStatus(currentStatus) ? currentStatus : undefined);
    setDraftSeatCount(seatCount !== undefined ? String(seatCount) : "");
    setDraftRoute(routeName ?? "");
    setSaveError(undefined);
    setIsEditing(true);
  }

  async function save(input: OwnTransportStatusInput) {
    setIsSaving(true);
    setSaveError(undefined);
    try {
      await onSave(input);
      setIsEditing(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : COPY.saveFailed);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <h2 className="mb-3 font-medium">{heading}</h2>
      {showForm ? (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (draftStatus === undefined) return;
            void save({
              status: draftStatus,
              ...(isDriving && { routeName: draftRoute }),
              ...(isOffering && { seatCount: parsedSeatCount }),
            });
          }}
        >
          <fieldset className="flex flex-col">
            <legend className="sr-only">{COPY.fieldsetLegend(heading)}</legend>
            {SELF_TRANSPORT_STATUSES.map((status) => (
              <label
                key={status}
                className="flex cursor-pointer items-center gap-3 py-2 text-sm"
              >
                <input
                  type="radio"
                  name={`transport-${direction}`}
                  value={status}
                  checked={draftStatus === status}
                  onChange={() => {
                    setDraftStatus(status);
                  }}
                  className="h-4 w-4"
                />
                {OPTION_LABELS[status]}
              </label>
            ))}
          </fieldset>
          {isOffering && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`transport-seats-${direction}`}>
                {COPY.seatCountLabel}
              </Label>
              <Input
                id={`transport-seats-${direction}`}
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_TRANSPORT_SEAT_COUNT}
                value={draftSeatCount}
                onChange={(event) => {
                  setDraftSeatCount(event.target.value);
                }}
                className="w-24"
              />
            </div>
          )}
          {isDriving && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`transport-route-${direction}`}>
                {COPY.routeLabel}
              </Label>
              <Input
                id={`transport-route-${direction}`}
                maxLength={MAX_ROUTE_NAME_LENGTH}
                placeholder={COPY.routePlaceholder}
                value={draftRoute}
                onChange={(event) => {
                  setDraftRoute(event.target.value);
                }}
              />
            </div>
          )}
          {saveError !== undefined && (
            <p role="alert" className="text-sm text-destructive">
              {saveError}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={!canSave}>
              {isSaving ? COPY.saving : COPY.updateTransport}
            </Button>
            {currentStatus !== undefined && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setIsEditing(false);
                }}
              >
                {COPY.cancel}
              </Button>
            )}
          </div>
        </form>
      ) : (
        <div className="flex items-center gap-2">
          <span className="text-sm text-zinc-500 dark:text-zinc-400">
            {COPY.statusPrefix}
          </span>
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-sm font-medium dark:bg-zinc-800">
            {describeStatus(
              currentStatus,
              seatCount,
              spareSeatCount,
              ridingWithName,
            )}
          </span>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="ml-auto"
            onClick={startEditing}
          >
            {COPY.edit}
          </Button>
        </div>
      )}
    </section>
  );
}
