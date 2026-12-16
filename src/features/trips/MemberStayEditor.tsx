"use client";

import { useState } from "react";
import { ActionRow } from "@/components/ui/action-row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateKey } from "@/lib/trips/format";
import { countStayNights, resolveStay, validateStay } from "@/lib/trips/stay";
import type { MemberStay, TripDayRange } from "@/lib/trips/stay";
import { MEMBER_STAY_EDITOR_COPY as COPY } from "./MemberStayEditor.copy";

export interface MemberStayEditorProps {
  /** Unique per row, so each editor's date inputs get distinct ids. */
  memberId: string;
  stay: MemberStay;
  range: TripDayRange;
  canEdit?: boolean;
  /** Persists the stay; rejects when the save fails. */
  onSave: (stay: MemberStay) => Promise<void>;
}

function describeStay(stay: MemberStay, range: TripDayRange): string {
  const nights = COPY.nights(countStayNights(stay, range));
  if (stay.arrivalDate === undefined && stay.departureDate === undefined) {
    return `${COPY.wholeTrip} · ${nights}`;
  }
  const { arrivalDate, departureDate } = resolveStay(stay, range);
  return `${formatDateKey(arrivalDate)} – ${formatDateKey(departureDate)} · ${nights}`;
}

/** A member's arrival and departure dates, editable by whoever may set them. */
export function MemberStayEditor({
  memberId,
  stay,
  range,
  canEdit = false,
  onSave,
}: MemberStayEditorProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [draft, setDraft] = useState(() => resolveStay(stay, range));
  const [error, setError] = useState<string | undefined>(undefined);

  function updateDraft(change: Partial<typeof draft>) {
    setDraft((prev) => ({ ...prev, ...change }));
    setError(undefined);
  }

  async function save(next: MemberStay) {
    const invalid = validateStay(next, range);
    if (invalid !== undefined) {
      setError(COPY.errors[invalid]);
      return;
    }
    setIsSaving(true);
    try {
      await onSave(next);
      setIsEditing(false);
      setError(undefined);
    } catch {
      setError(COPY.saveFailed);
    } finally {
      setIsSaving(false);
    }
  }

  // Dates equal to the trip's boundaries (or cleared inputs) are stored as
  // absent, so a member who picks the full range is "whole trip" and follows
  // later date changes.
  const draftStay: MemberStay = {
    ...(draft.arrivalDate !== "" &&
      draft.arrivalDate !== range.startDate && {
        arrivalDate: draft.arrivalDate,
      }),
    ...(draft.departureDate !== "" &&
      draft.departureDate !== range.endDate && {
        departureDate: draft.departureDate,
      }),
  };

  return isEditing ? (
    <form
      className="mt-2 flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        void save(draftStay);
      }}
    >
      <div className="flex flex-wrap gap-2">
        <div className="flex flex-1 flex-col gap-1">
          <Label htmlFor={`${memberId}-arrival`}>{COPY.arrivalLabel}</Label>
          <Input
            id={`${memberId}-arrival`}
            type="date"
            min={range.startDate}
            max={range.endDate}
            value={draft.arrivalDate}
            onChange={(event) => {
              updateDraft({ arrivalDate: event.target.value });
            }}
          />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <Label htmlFor={`${memberId}-departure`}>{COPY.departureLabel}</Label>
          <Input
            id={`${memberId}-departure`}
            type="date"
            min={range.startDate}
            max={range.endDate}
            value={draft.departureDate}
            onChange={(event) => {
              updateDraft({ departureDate: event.target.value });
            }}
          />
        </div>
      </div>
      {error !== undefined && (
        <p role="alert" className="text-xs text-red-500">
          {error}
        </p>
      )}
      <ActionRow
        primary={
          <Button type="submit" size="sm" disabled={isSaving}>
            {COPY.save}
          </Button>
        }
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isSaving}
          onClick={() => {
            void save({});
          }}
        >
          {COPY.wholeTrip}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isSaving}
          onClick={() => {
            setIsEditing(false);
            setError(undefined);
          }}
        >
          {COPY.cancel}
        </Button>
      </ActionRow>
    </form>
  ) : (
    <div className="flex items-center gap-2 text-xs text-zinc-500">
      <span>{describeStay(stay, range)}</span>
      {canEdit && (
        <Button
          type="button"
          variant="link"
          size="sm"
          className="h-auto p-0 text-xs underline"
          onClick={() => {
            setDraft(resolveStay(stay, range));
            setIsEditing(true);
          }}
        >
          {COPY.editDates}
        </Button>
      )}
    </div>
  );
}
