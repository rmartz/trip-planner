import { z } from "zod";
import {
  TimeOfDaySlot,
  TimeOfDaySlotType,
  TransportationMode,
} from "@/lib/types/activity";
import type { ActivityProposalInput } from "@/lib/types/activity";

export const MAX_PROPOSAL_NAME_LENGTH = 120;
export const MAX_PROPOSAL_DESCRIPTION_LENGTH = 1000;

const proposalInputSchema = z
  .object({
    name: z.string().trim().min(1).max(MAX_PROPOSAL_NAME_LENGTH),
    description: z
      .string()
      .trim()
      .max(MAX_PROPOSAL_DESCRIPTION_LENGTH)
      .optional(),
    estimatedDurationMinutes: z.number().int().positive(),
    timeOfDaySlot: z
      .object({
        type: z.enum(TimeOfDaySlotType),
        slots: z
          .array(z.enum(TimeOfDaySlot))
          .min(1)
          .refine((slots) => new Set(slots).size === slots.length, {
            error: "slots must not repeat",
          }),
      })
      .optional(),
    groupSize: z
      .object({
        min: z.number().int().positive().optional(),
        max: z.number().int().positive().optional(),
      })
      .refine(
        ({ max, min }) => min === undefined || max === undefined || min <= max,
        { error: "groupSize.min must not exceed groupSize.max" },
      )
      .optional(),
    costPerPerson: z.number().nonnegative().optional(),
    transportationRequired: z.enum(TransportationMode).optional(),
  })
  .strict();

export type ParseProposalInputResult =
  | { success: true; input: ActivityProposalInput }
  | { success: false; error: string };

/**
 * Validates an untrusted request body as an activity proposal. An empty
 * description is dropped, so clearing it on edit removes the field.
 */
export function parseActivityProposalInput(
  body: unknown,
): ParseProposalInputResult {
  const result = proposalInputSchema.safeParse(body);
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue?.path.join(".") ?? "";
    return {
      success: false,
      error: path ? `${path}: ${issue?.message ?? ""}` : "Invalid proposal",
    };
  }
  const { description, groupSize, ...rest } = result.data;
  return {
    success: true,
    input: {
      ...rest,
      ...(description !== undefined && description !== ""
        ? { description }
        : {}),
      ...(groupSize !== undefined &&
      (groupSize.min !== undefined || groupSize.max !== undefined)
        ? {
            groupSize: {
              ...(groupSize.min !== undefined ? { min: groupSize.min } : {}),
              ...(groupSize.max !== undefined ? { max: groupSize.max } : {}),
            },
          }
        : {}),
    },
  };
}
