import { describe, expect, it } from "vitest";
import { TimeOfDaySlot } from "@/lib/types/activity";
import { parseActivityPinInput } from "./pin-input";

describe("parseActivityPinInput", () => {
  it("accepts an unpin", () => {
    expect(parseActivityPinInput({ pinned: false })).toEqual({
      success: true,
      pin: { pinned: false },
    });
  });

  it("accepts a pin without a slot", () => {
    expect(parseActivityPinInput({ pinned: true })).toEqual({
      success: true,
      pin: { pinned: true },
    });
  });

  it("accepts a pin to a slot", () => {
    expect(
      parseActivityPinInput({ pinned: true, slot: TimeOfDaySlot.LateEvening }),
    ).toEqual({
      success: true,
      pin: { pinned: true, slot: TimeOfDaySlot.LateEvening },
    });
  });

  it("rejects a slot on an unpin", () => {
    expect(
      parseActivityPinInput({ pinned: false, slot: TimeOfDaySlot.Morning })
        .success,
    ).toBe(false);
  });

  it("rejects an unknown slot", () => {
    expect(parseActivityPinInput({ pinned: true, slot: "brunch" }).success).toBe(
      false,
    );
  });

  it("rejects a body without pinned", () => {
    expect(parseActivityPinInput({}).success).toBe(false);
  });
});
