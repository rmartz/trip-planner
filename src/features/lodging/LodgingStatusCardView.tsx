"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LodgingStatus } from "@/lib/types/lodging";
import {
  MAX_LODGING_GUEST_COUNT,
  type OwnLodgingStatusInput,
  SELF_LODGING_STATUSES,
  type SelfLodgingStatus,
} from "@/lib/trips/lodging";
import type { Stop } from "@/lib/types/trip";
import { LODGING_STATUS_CARD_COPY } from "./LodgingStatusCardView.copy";
import { describeStatus, OPTION_LABELS } from "./lodging-status-labels";
import { StopHostingConfirmView } from "./StopHostingConfirmView";

const COPY = LODGING_STATUS_CARD_COPY;

export interface LodgingStatusCardViewProps {
  currentStatus: LodgingStatus | undefined;
  /** The host's spare beds, when `currentStatus` is `SecuredCapacity`. */
  guestCount?: number;
  /** Who is staying with the host, when `currentStatus` is `SecuredCapacity`. */
  guestNames?: string[];
  /**
   * The host's pending invitations, when `currentStatus` is
   * `SecuredCapacity`; leaving hosting asks first while any remain.
   */
  invitedNames?: string[];
  onSave: (input: OwnLodgingStatusInput) => Promise<void>;
  /** The host's name, when `currentStatus` is `SharingWith`. */
  sharingWithName?: string;
  /** The host's beds no guest has taken yet, when `currentStatus` is `SecuredCapacity`. */
  spareBedCount?: number;
  stop: Stop;
}

function isSelfStatus(
  status: LodgingStatus | undefined,
): status is SelfLodgingStatus {
  return SELF_LODGING_STATUSES.some((option) => option === status);
}

export function LodgingStatusCardView({
  currentStatus,
  guestCount,
  guestNames = [],
  invitedNames = [],
  onSave,
  sharingWithName,
  spareBedCount,
  stop,
}: LodgingStatusCardViewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftStatus, setDraftStatus] = useState<SelfLodgingStatus>();
  const [draftGuestCount, setDraftGuestCount] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  // The save waiting on the host to confirm they're stopping hosting.
  const [pendingStop, setPendingStop] = useState<OwnLodgingStatusInput>();

  const showForm = currentStatus === undefined || isEditing;
  const showGuests =
    currentStatus === LodgingStatus.SecuredCapacity && guestNames.length > 0;
  const parsedGuestCount = Number(draftGuestCount);
  const isHosting = draftStatus === LodgingStatus.SecuredCapacity;
  const canSave =
    draftStatus !== undefined &&
    !isSaving &&
    pendingStop === undefined &&
    (!isHosting ||
      (Number.isInteger(parsedGuestCount) &&
        parsedGuestCount >= 1 &&
        parsedGuestCount <= MAX_LODGING_GUEST_COUNT));

  function startEditing() {
    setDraftStatus(isSelfStatus(currentStatus) ? currentStatus : undefined);
    setDraftGuestCount(guestCount !== undefined ? String(guestCount) : "");
    setSaveError(undefined);
    setPendingStop(undefined);
    setIsEditing(true);
  }

  async function save(input: OwnLodgingStatusInput) {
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
      <h2 className="mb-3 font-medium">{COPY.heading}</h2>
      {showForm ? (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (draftStatus === undefined) return;
            const input = {
              status: draftStatus,
              ...(isHosting && { guestCount: parsedGuestCount }),
            };
            const stopsHosting =
              currentStatus === LodgingStatus.SecuredCapacity && !isHosting;
            if (
              stopsHosting &&
              (guestNames.length > 0 || invitedNames.length > 0)
            ) {
              setPendingStop(input);
              return;
            }
            void save(input);
          }}
        >
          <fieldset className="flex flex-col">
            <legend className="sr-only">
              {COPY.fieldsetLegend(stop.name)}
            </legend>
            {SELF_LODGING_STATUSES.map((status) => (
              <label
                key={status}
                className="flex cursor-pointer items-center gap-3 py-2 text-sm"
              >
                <input
                  type="radio"
                  name={`lodging-${stop.stopId}`}
                  value={status}
                  checked={draftStatus === status}
                  // Locked while the host confirms, so the save they confirm
                  // is the choice shown.
                  disabled={pendingStop !== undefined}
                  onChange={() => {
                    setDraftStatus(status);
                  }}
                  className="h-4 w-4"
                />
                {OPTION_LABELS[status]}
              </label>
            ))}
          </fieldset>
          {isHosting && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`lodging-guests-${stop.stopId}`}>
                {COPY.guestCountLabel}
              </Label>
              <Input
                id={`lodging-guests-${stop.stopId}`}
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_LODGING_GUEST_COUNT}
                disabled={pendingStop !== undefined}
                value={draftGuestCount}
                onChange={(event) => {
                  setDraftGuestCount(event.target.value);
                }}
                className="w-24"
              />
            </div>
          )}
          {pendingStop !== undefined && (
            <StopHostingConfirmView
              guestNames={guestNames}
              invitedNames={invitedNames}
              onCancel={() => {
                setPendingStop(undefined);
              }}
              onConfirm={() => {
                setPendingStop(undefined);
                void save(pendingStop);
              }}
            />
          )}
          {saveError !== undefined && (
            <p role="alert" className="text-sm text-destructive">
              {saveError}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={!canSave}>
              {isSaving ? COPY.saving : COPY.updateLodging}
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
              onClick={startEditing}
            >
              {COPY.edit}
            </Button>
          </div>
          {showGuests && (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {COPY.guestsStaying(guestNames)}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
