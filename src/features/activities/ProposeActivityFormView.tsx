"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  type ProposeActivityOptionalFieldsValues,
  ProposeActivityOptionalFieldsView,
} from "./ProposeActivityOptionalFieldsView";
import { parseProposalForm, type ProposalFormErrors } from "./proposal-form";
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
  /** Shown above the buttons, and scrolled to, when saving failed. */
  submitError?: string;
}

function numberField(value: number | undefined): string {
  return value !== undefined ? String(value) : "";
}

/** The form scrolls inside its sheet, so an error can land out of view. */
function scrollIntoView(element: HTMLElement | null) {
  element?.scrollIntoView({ block: "nearest" });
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
  const [errors, setErrors] = useState<ProposalFormErrors>({});

  function handleSlotToggle(slot: TimeOfDaySlot) {
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot],
    );
  }

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    const result = parseProposalForm({
      name,
      description,
      durationMinutes,
      selectedSlots,
      slotType,
      optionalFields,
    });
    setErrors(result.ok ? {} : result.errors);
    if (result.ok) onSubmit(result.input);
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
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name}</p>
        )}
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
        {errors.duration && (
          <p className="text-sm text-destructive">{errors.duration}</p>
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
        {...(errors.groupSize !== undefined
          ? { groupSizeError: errors.groupSize }
          : {})}
        {...(errors.cost !== undefined ? { costError: errors.cost } : {})}
      />

      {submitError !== undefined && (
        <p
          ref={scrollIntoView}
          role="alert"
          className="text-sm text-destructive"
        >
          {submitError}
        </p>
      )}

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
    </form>
  );
}
