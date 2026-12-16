import { z } from "zod";
import { type ActivityPin, TimeOfDaySlot } from "@/lib/types/activity";

const pinInputSchema = z.discriminatedUnion("pinned", [
  z.object({ pinned: z.literal(false) }).strict(),
  z
    .object({ pinned: z.literal(true), slot: z.enum(TimeOfDaySlot).optional() })
    .strict(),
]);

export type ParsePinInputResult =
  | { success: true; pin: ActivityPin }
  | { success: false; error: string };

/** Validates an untrusted request body as an activity pin. */
export function parseActivityPinInput(body: unknown): ParsePinInputResult {
  const result = pinInputSchema.safeParse(body);
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue?.path.join(".") ?? "";
    return {
      success: false,
      error: path ? `${path}: ${issue?.message ?? ""}` : "Invalid pin",
    };
  }
  const pin = result.data;
  if (!pin.pinned) return { success: true, pin: { pinned: false } };
  return {
    success: true,
    pin:
      pin.slot !== undefined
        ? { pinned: true, slot: pin.slot }
        : { pinned: true },
  };
}
