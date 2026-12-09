"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  type ProposeActivityOptionalFieldsValues,
  ProposeActivityOptionalFieldsView,
} from "./ProposeActivityOptionalFieldsView";
import { SCREEN_ACTIVITIES_COPY } from "./ScreenActivities.copy";
import {
  MAX_PROPOSAL_DESCRIPTION_LENGTH,
  MAX_PROPOSAL_NAME_LENGTH,
} from "@/lib/activities/proposal-input";
import { TimeOfDaySlot, TimeOfDaySlotType } from "@/lib/types/activity";
import type { ActivityProposalInput } from "@/lib/types/activity";

export type { ActivityProposalInput };

export interface ProposeActivityFormViewProps {
  onSubmit: (input: ActivityProposalInput) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
  /** Prefills the form to edit an existing proposal. */
  initialValues?: ActivityProposalInput;
  /** Shown under the buttons when saving failed. */
  submitError?: string;
}

function numberField(value: number | undefined): string {
  return value !== undefined ? String(value) : "";
}

const TIME_OF_DAY_OPTIONS: { value: TimeOfDaySlot; label: string }[] = [
  { value: TimeOfDaySlot.EarlyMorning, label: "Early Morning" },
  { value: TimeOfDaySlot.Morning, label: "Morning" },
  { value: TimeOfDaySlot.Afternoon, label: "Afternoon" },
  { value: TimeOfDaySlot.Evening, label: "Evening" },
  { value: TimeOfDaySlot.LateEvening, label: "Late Evening" },
];

export function ProposeActivityFormView({
  onSubmit,
  onCancel,
  isSubmitting = false,
  initialValues,
  submitError,
}: ProposeActivityFormViewProps) {
  const isEdit = initialValues !== undefined;
  const [name, setName] = useState(initialValues?.name ?? "");
  const [description, setDescription] = useState(
    initialValues?.description ?? "",
  );
  const [durationMinutes, setDurationMinutes] = useState(
    numberField(initialValues?.estimatedDurationMinutes ?? 60),
  );
  const [selectedSlots, setSelectedSlots] = useState<TimeOfDaySlot[]>(
    initialValues?.timeOfDaySlot?.slots ?? [],
  );
  const [slotType, setSlotType] = useState<TimeOfDaySlotType>(
    initialValues?.timeOfDaySlot?.type ?? TimeOfDaySlotType.PreferredIn,
  );
  const [optionalFields, setOptionalFields] =
    useState<ProposeActivityOptionalFieldsValues>({
      groupSizeMin: numberField(initialValues?.groupSize?.min),
      groupSizeMax: numberField(initialValues?.groupSize?.max),
      costPerPerson: numberField(initialValues?.costPerPerson),
      transport: initialValues?.transportationRequired ?? "",
    });
  const [nameError, setNameError] = useState<string | undefined>();
  const [durationError, setDurationError] = useState<string | undefined>();
  const [groupSizeError, setGroupSizeError] = useState<string | undefined>();

  function handleSlotToggle(slot: TimeOfDaySlot) {
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot],
    );
  }

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    setNameError(undefined);
    setDurationError(undefined);
    setGroupSizeError(undefined);
    const { costPerPerson, groupSizeMax, groupSizeMin, transport } =
      optionalFields;

    let hasError = false;

    if (!name.trim()) {
      setNameError(SCREEN_ACTIVITIES_COPY.nameRequired);
      hasError = true;
    }

    const durationNum = durationMinutes !== "" ? Number(durationMinutes) : 0;
    if (durationNum < 1 || !Number.isInteger(durationNum)) {
      setDurationError(SCREEN_ACTIVITIES_COPY.durationRequired);
      hasError = true;
    }

    const minNum = groupSizeMin !== "" ? Number(groupSizeMin) : undefined;
    const maxNum = groupSizeMax !== "" ? Number(groupSizeMax) : undefined;
    if (
      (minNum !== undefined && maxNum !== undefined && minNum > maxNum) ||
      [minNum, maxNum].some(
        (size) => size !== undefined && (size < 1 || !Number.isInteger(size)),
      )
    ) {
      setGroupSizeError(SCREEN_ACTIVITIES_COPY.groupSizeInvalid);
      hasError = true;
    }

    if (hasError) {
      return;
    }

    const timeOfDaySlot =
      selectedSlots.length > 0
        ? { type: slotType, slots: selectedSlots }
        : undefined;

    const groupSize =
      minNum !== undefined || maxNum !== undefined
        ? { min: minNum, max: maxNum }
        : undefined;

    const costNum = costPerPerson !== "" ? Number(costPerPerson) : undefined;

    onSubmit({
      name: name.trim(),
      ...(description.trim() !== "" ? { description: description.trim() } : {}),
      estimatedDurationMinutes: durationNum,
      ...(timeOfDaySlot !== undefined ? { timeOfDaySlot } : {}),
      ...(groupSize !== undefined ? { groupSize } : {}),
      ...(costNum !== undefined ? { costPerPerson: costNum } : {}),
      ...(transport !== "" ? { transportationRequired: transport } : {}),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-4">
      <h2 className="text-lg font-semibold">
        {isEdit
          ? SCREEN_ACTIVITIES_COPY.editFormTitle
          : SCREEN_ACTIVITIES_COPY.proposalFormTitle}
      </h2>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="activity-name">
          {SCREEN_ACTIVITIES_COPY.nameLabel}
        </Label>
        <Input
          id="activity-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
          }}
          maxLength={MAX_PROPOSAL_NAME_LENGTH}
          placeholder={SCREEN_ACTIVITIES_COPY.namePlaceholder}
        />
        {nameError && <p className="text-sm text-destructive">{nameError}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="activity-description">
          {SCREEN_ACTIVITIES_COPY.descriptionLabel}
        </Label>
        <Input
          id="activity-description"
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
          }}
          maxLength={MAX_PROPOSAL_DESCRIPTION_LENGTH}
          placeholder={SCREEN_ACTIVITIES_COPY.descriptionPlaceholder}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="activity-duration">
          {SCREEN_ACTIVITIES_COPY.durationLabel}
        </Label>
        <Input
          id="activity-duration"
          type="number"
          min={1}
          step={1}
          value={durationMinutes}
          onChange={(e) => {
            setDurationMinutes(e.target.value);
          }}
        />
        {durationError && (
          <p className="text-sm text-destructive">{durationError}</p>
        )}
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-sm font-medium leading-none">
          {SCREEN_ACTIVITIES_COPY.timeOfDayLabel}
        </legend>
        <div className="flex gap-2 mt-1">
          <label className="flex items-center gap-1.5 text-sm">
            <input
              type="radio"
              name="slot-type"
              value={TimeOfDaySlotType.PreferredIn}
              checked={slotType === TimeOfDaySlotType.PreferredIn}
              onChange={() => {
                setSlotType(TimeOfDaySlotType.PreferredIn);
              }}
            />
            {SCREEN_ACTIVITIES_COPY.timeOfDayTypePreferred}
          </label>
          <label className="flex items-center gap-1.5 text-sm">
            <input
              type="radio"
              name="slot-type"
              value={TimeOfDaySlotType.MustOccurIn}
              checked={slotType === TimeOfDaySlotType.MustOccurIn}
              onChange={() => {
                setSlotType(TimeOfDaySlotType.MustOccurIn);
              }}
            />
            {SCREEN_ACTIVITIES_COPY.timeOfDayTypeMust}
          </label>
        </div>
        <div className="flex flex-wrap gap-2 mt-1">
          {TIME_OF_DAY_OPTIONS.map(({ value, label }) => (
            <label key={value} className="flex items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                value={value}
                checked={selectedSlots.includes(value)}
                onChange={() => {
                  handleSlotToggle(value);
                }}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <ProposeActivityOptionalFieldsView
        values={optionalFields}
        onChange={setOptionalFields}
        {...(groupSizeError !== undefined ? { groupSizeError } : {})}
      />

      <div className="flex gap-2 pt-2">
        <Button type="submit" disabled={isSubmitting}>
          {isEdit
            ? SCREEN_ACTIVITIES_COPY.saveButton
            : SCREEN_ACTIVITIES_COPY.submitButton}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          {SCREEN_ACTIVITIES_COPY.cancelButton}
        </Button>
      </div>
      {submitError !== undefined && (
        <p role="alert" className="text-sm text-destructive">
          {submitError}
        </p>
      )}
    </form>
  );
}
