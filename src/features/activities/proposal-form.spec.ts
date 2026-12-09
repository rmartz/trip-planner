import { describe, expect, it } from "vitest";
import {
  TimeOfDaySlot,
  TimeOfDaySlotType,
  TransportationMode,
} from "@/lib/types/activity";
import { parseProposalForm, type ProposalFormValues } from "./proposal-form";
import { SCREEN_ACTIVITIES_COPY } from "./ScreenActivities.copy";

function makeProposalFormValues(
  overrides: Partial<ProposalFormValues> = {},
): ProposalFormValues {
  return {
    name: "  Ferry ride  ",
    description: "",
    durationMinutes: "75",
    selectedSlots: [],
    slotType: TimeOfDaySlotType.PreferredIn,
    optionalFields: {
      groupSizeMin: "",
      groupSizeMax: "",
      costPerPerson: "",
      transport: "",
    },
    ...overrides,
  };
}

function errorsOf(values: ProposalFormValues) {
  const result = parseProposalForm(values);
  return result.ok ? undefined : result.errors;
}

describe("parseProposalForm", () => {
  it("builds the minimal input with a trimmed name", () => {
    expect(parseProposalForm(makeProposalFormValues())).toEqual({
      ok: true,
      input: { name: "Ferry ride", estimatedDurationMinutes: 75 },
    });
  });

  it("includes every filled optional field", () => {
    const result = parseProposalForm(
      makeProposalFormValues({
        description: " Bring a jacket ",
        selectedSlots: [TimeOfDaySlot.Evening],
        slotType: TimeOfDaySlotType.MustOccurIn,
        optionalFields: {
          groupSizeMin: "2",
          groupSizeMax: "6",
          costPerPerson: "18.5",
          transport: TransportationMode.PublicTransit,
        },
      }),
    );
    expect(result).toEqual({
      ok: true,
      input: {
        name: "Ferry ride",
        description: "Bring a jacket",
        estimatedDurationMinutes: 75,
        timeOfDaySlot: {
          type: TimeOfDaySlotType.MustOccurIn,
          slots: [TimeOfDaySlot.Evening],
        },
        groupSize: { min: 2, max: 6 },
        costPerPerson: 18.5,
        transportationRequired: TransportationMode.PublicTransit,
      },
    });
  });

  it("rejects a blank name", () => {
    expect(errorsOf(makeProposalFormValues({ name: "   " }))).toEqual({
      name: SCREEN_ACTIVITIES_COPY.nameRequired,
    });
  });

  it("rejects a fractional duration", () => {
    expect(
      errorsOf(makeProposalFormValues({ durationMinutes: "12.5" })),
    ).toEqual({ duration: SCREEN_ACTIVITIES_COPY.durationRequired });
  });

  it("rejects a group size minimum above its maximum", () => {
    expect(
      errorsOf(
        makeProposalFormValues({
          optionalFields: {
            groupSizeMin: "8",
            groupSizeMax: "3",
            costPerPerson: "",
            transport: "",
          },
        }),
      ),
    ).toEqual({ groupSize: SCREEN_ACTIVITIES_COPY.groupSizeInvalid });
  });

  it("rejects a negative cost", () => {
    expect(
      errorsOf(
        makeProposalFormValues({
          optionalFields: {
            groupSizeMin: "",
            groupSizeMax: "",
            costPerPerson: "-5",
            transport: "",
          },
        }),
      ),
    ).toEqual({ cost: SCREEN_ACTIVITIES_COPY.costInvalid });
  });
});
