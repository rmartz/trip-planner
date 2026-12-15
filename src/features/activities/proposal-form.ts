import type {
  ActivityProposalInput,
  TimeOfDaySlot,
  TimeOfDaySlotType,
} from "@/lib/types/activity";
import type { ProposeActivityOptionalFieldsValues } from "./ProposeActivityOptionalFieldsView";
import { SCREEN_ACTIVITIES_COPY } from "./ScreenActivities.copy";

/** The proposal form's raw field values, as typed. */
export interface ProposalFormValues {
  name: string;
  description: string;
  durationMinutes: string;
  selectedSlots: TimeOfDaySlot[];
  slotType: TimeOfDaySlotType;
  optionalFields: ProposeActivityOptionalFieldsValues;
}

export interface ProposalFormErrors {
  cost?: string;
  name?: string;
  duration?: string;
  groupSize?: string;
}

export type ProposalFormResult =
  | { ok: true; input: ActivityProposalInput }
  | { ok: false; errors: ProposalFormErrors };

function optionalNumber(value: string): number | undefined {
  return value !== "" ? Number(value) : undefined;
}

function isPositiveInteger(value: number): boolean {
  return Number.isInteger(value) && value >= 1;
}

/** Validates the form's fields and builds the proposal input from them. */
export function parseProposalForm(
  values: ProposalFormValues,
): ProposalFormResult {
  const { costPerPerson, groupSizeMax, groupSizeMin, transport } =
    values.optionalFields;
  const name = values.name.trim();
  const description = values.description.trim();
  const duration = optionalNumber(values.durationMinutes) ?? 0;
  const min = optionalNumber(groupSizeMin);
  const max = optionalNumber(groupSizeMax);
  const cost = optionalNumber(costPerPerson);

  const groupSizeInvalid =
    (min !== undefined && max !== undefined && min > max) ||
    [min, max].some((size) => size !== undefined && !isPositiveInteger(size));
  const errors: ProposalFormErrors = {
    ...(cost !== undefined && !(Number.isFinite(cost) && cost >= 0)
      ? { cost: SCREEN_ACTIVITIES_COPY.costInvalid }
      : {}),
    ...(name === "" ? { name: SCREEN_ACTIVITIES_COPY.nameRequired } : {}),
    ...(!isPositiveInteger(duration)
      ? { duration: SCREEN_ACTIVITIES_COPY.durationRequired }
      : {}),
    ...(groupSizeInvalid
      ? { groupSize: SCREEN_ACTIVITIES_COPY.groupSizeInvalid }
      : {}),
  };
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    input: {
      name,
      ...(description !== "" ? { description } : {}),
      estimatedDurationMinutes: duration,
      ...(values.selectedSlots.length > 0
        ? {
            timeOfDaySlot: {
              type: values.slotType,
              slots: values.selectedSlots,
            },
          }
        : {}),
      ...(min !== undefined || max !== undefined
        ? { groupSize: { min, max } }
        : {}),
      ...(cost !== undefined ? { costPerPerson: cost } : {}),
      ...(transport !== "" ? { transportationRequired: transport } : {}),
    },
  };
}
