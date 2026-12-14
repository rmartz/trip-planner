import { describe, expect, it } from "vitest";
import {
  TimeOfDaySlot,
  TimeOfDaySlotType,
  TransportationMode,
} from "@/lib/types/activity";
import { parseActivityProposalInput } from "./proposal-input";

function makeProposalBody(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    name: "Glass blowing class",
    estimatedDurationMinutes: 75,
    ...overrides,
  };
}

describe("parseActivityProposalInput", () => {
  it("accepts a minimal proposal", () => {
    expect(parseActivityProposalInput(makeProposalBody())).toEqual({
      success: true,
      input: { name: "Glass blowing class", estimatedDurationMinutes: 75 },
    });
  });

  it("accepts every optional field", () => {
    const body = makeProposalBody({
      description: "Hands-on workshop",
      timeOfDaySlot: {
        type: TimeOfDaySlotType.MustOccurIn,
        slots: [TimeOfDaySlot.Afternoon, TimeOfDaySlot.Evening],
      },
      groupSize: { min: 3, max: 7 },
      costPerPerson: 65,
      transportationRequired: TransportationMode.PublicTransit,
    });

    expect(parseActivityProposalInput(body)).toEqual({
      success: true,
      input: body,
    });
  });

  it("rejects a repeated time-of-day slot", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({
        timeOfDaySlot: {
          type: TimeOfDaySlotType.PreferredIn,
          slots: [TimeOfDaySlot.Evening, TimeOfDaySlot.Evening],
        },
      }),
    );

    expect(result.success).toBe(false);
  });

  it("trims the name", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({ name: "  Night market  " }),
    );

    expect(result.success && result.input.name).toBe("Night market");
  });

  it("trims the description", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({ description: "  Bring cash  " }),
    );

    expect(result.success && result.input.description).toBe("Bring cash");
  });

  it("drops a description that is empty after trimming", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({ description: "   " }),
    );

    expect(result.success && "description" in result.input).toBe(false);
  });

  it("rejects a missing name", () => {
    const result = parseActivityProposalInput({
      estimatedDurationMinutes: 75,
    });

    expect(result.success).toBe(false);
  });

  it("rejects a whitespace-only name", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({ name: "    " }),
    );

    expect(result.success).toBe(false);
  });

  it("rejects a missing duration", () => {
    const result = parseActivityProposalInput({ name: "Glass blowing class" });

    expect(result.success).toBe(false);
  });

  it("rejects a non-positive duration", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({ estimatedDurationMinutes: 0 }),
    );

    expect(result.success).toBe(false);
  });

  it("rejects a fractional duration", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({ estimatedDurationMinutes: 30.5 }),
    );

    expect(result.success).toBe(false);
  });

  it("names the failing field in the error", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({ estimatedDurationMinutes: -5 }),
    );

    expect(!result.success && result.error).toMatch(
      /^estimatedDurationMinutes: /,
    );
  });

  it("rejects a group size whose min exceeds its max", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({ groupSize: { min: 9, max: 4 } }),
    );

    expect(result.success).toBe(false);
  });

  it("accepts a group size with only a max", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({ groupSize: { max: 4 } }),
    );

    expect(result.success && result.input.groupSize).toEqual({ max: 4 });
  });

  it("drops an empty group size", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({ groupSize: {} }),
    );

    expect(result.success && "groupSize" in result.input).toBe(false);
  });

  it("rejects unknown keys", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({ pinned: true }),
    );

    expect(result.success).toBe(false);
  });

  it("rejects an unknown transportation mode", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({ transportationRequired: "teleport" }),
    );

    expect(result.success).toBe(false);
  });

  it("rejects an unknown time-of-day slot", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({
        timeOfDaySlot: {
          type: TimeOfDaySlotType.PreferredIn,
          slots: ["midnight"],
        },
      }),
    );

    expect(result.success).toBe(false);
  });

  it("rejects an unknown time-of-day slot type", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({
        timeOfDaySlot: { type: "sometimes", slots: [TimeOfDaySlot.Morning] },
      }),
    );

    expect(result.success).toBe(false);
  });

  it("rejects a time-of-day slot with no slots", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({
        timeOfDaySlot: { type: TimeOfDaySlotType.PreferredIn, slots: [] },
      }),
    );

    expect(result.success).toBe(false);
  });

  it("rejects a negative cost per person", () => {
    const result = parseActivityProposalInput(
      makeProposalBody({ costPerPerson: -1 }),
    );

    expect(result.success).toBe(false);
  });

  it("rejects a non-object body", () => {
    expect(parseActivityProposalInput("Glass blowing class").success).toBe(
      false,
    );
  });
});
