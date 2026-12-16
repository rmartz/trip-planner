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

const COPY = LODGING_STATUS_CARD_COPY;

const OPTION_LABELS: Record<SelfLodgingStatus, string> = {
  [LodgingStatus.NeedLodging]: COPY.needLodgingLabel,
  [LodgingStatus.SecuredCapacity]: COPY.securedCapacityLabel,
  [LodgingStatus.SecuredPrivate]: COPY.securedPrivateLabel,
};

export interface LodgingStatusCardViewProps {
  currentStatus: LodgingStatus | undefined;
  /** The host's spare beds, when `currentStatus` is `SecuredCapacity`. */
  guestCount?: number;
  /** Who is staying with the host, when `currentStatus` is `SecuredCapacity`. */
  guestNames?: string[];
  onSave: (input: OwnLodgingStatusInput) => Promise<void>;
  /** The host's name, when `currentStatus` is `SharingWith`. */
  sharingWithName?: string;
  /** The host's beds no guest has taken yet, when `currentStatus` is `SecuredCapacity`. */
  spareBedCount?: number;
  stop: Stop;
}

function describeStatus(
  status: LodgingStatus | undefined,
  guestCount: number | undefined,
  spareBedCount: number | undefined,
  sharingWithName: string | undefined,
): string {
  if (status === undefined) return COPY.noStatus;
  if (status === LodgingStatus.SharingWith) {
    return COPY.sharingWithLabel(sharingWithName ?? "");
  }
  if (status === LodgingStatus.SecuredCapacity) {
    return COPY.hostingSummary(
      guestCount ?? 0,
      spareBedCount ?? guestCount ?? 0,
    );
  }
  return OPTION_LABELS[status];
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

  const showForm = currentStatus === undefined || isEditing;
  const showGuests =
    currentStatus === LodgingStatus.SecuredCapacity && guestNames.length > 0;
  const parsedGuestCount = Number(draftGuestCount);
  const isHosting = draftStatus === LodgingStatus.SecuredCapacity;
  const canSave =
    draftStatus !== undefined &&
    !isSaving &&
    (!isHosting ||
      (Number.isInteger(parsedGuestCount) &&
        parsedGuestCount >= 1 &&
        parsedGuestCount <= MAX_LODGING_GUEST_COUNT));

  function startEditing() {
    setDraftStatus(isSelfStatus(currentStatus) ? currentStatus : undefined);
    setDraftGuestCount(guestCount !== undefined ? String(guestCount) : "");
    setSaveError(undefined);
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
            void save({
              status: draftStatus,
              ...(isHosting && { guestCount: parsedGuestCount }),
            });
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
                value={draftGuestCount}
                onChange={(event) => {
                  setDraftGuestCount(event.target.value);
                }}
                className="w-24"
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
