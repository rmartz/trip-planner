import { beforeEach, describe, expect, it, vi } from "vitest";
import { FieldValue } from "firebase-admin/firestore";
import { type ActivityPin, TimeOfDaySlot } from "@/lib/types/activity";
import { TripRole } from "@/lib/types/trip";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { ActivityPinForbiddenError, setActivityPin } from "../activities";
import { NotFoundError } from "../errors";
import { makeFakeFirestore, writeTo } from "../__fixtures__/fake-firestore";

const ACTIVITY_PATH = "trips/trip-4/stops/stop-2/activities/act-7";

function stubStore(store: Record<string, Record<string, unknown>>) {
  const fake = makeFakeFirestore(store);
  vi.mocked(getAdminFirestore).mockReturnValue(fake.db);
  return fake;
}

function pin(role: TripRole, value: ActivityPin) {
  return setActivityPin(role, "trip-4", "stop-2", "act-7", value);
}

describe("setActivityPin", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("pins an activity to a slot", async () => {
    const fake = stubStore({ [ACTIVITY_PATH]: { name: "Ferry ride" } });

    await pin(TripRole.Planner, {
      pinned: true,
      slot: TimeOfDaySlot.Afternoon,
    });

    expect(writeTo(fake.transaction.update, ACTIVITY_PATH)).toEqual({
      pinned: true,
      pinnedSlot: TimeOfDaySlot.Afternoon,
    });
  });

  it("clears an earlier slot when pinned without one", async () => {
    const fake = stubStore({
      [ACTIVITY_PATH]: {
        name: "Ferry ride",
        pinned: true,
        pinnedSlot: TimeOfDaySlot.Morning,
      },
    });

    await pin(TripRole.Planner, { pinned: true });

    expect(writeTo(fake.transaction.update, ACTIVITY_PATH)).toEqual({
      pinned: true,
      pinnedSlot: FieldValue.delete(),
    });
  });

  it("clears both fields when unpinned", async () => {
    const fake = stubStore({
      [ACTIVITY_PATH]: {
        name: "Ferry ride",
        pinned: true,
        pinnedSlot: TimeOfDaySlot.Evening,
      },
    });

    await pin(TripRole.Planner, { pinned: false });

    expect(writeTo(fake.transaction.update, ACTIVITY_PATH)).toEqual({
      pinned: FieldValue.delete(),
      pinnedSlot: FieldValue.delete(),
    });
  });

  it("rejects a Guest with ActivityPinForbiddenError", async () => {
    stubStore({ [ACTIVITY_PATH]: { name: "Ferry ride" } });

    await expect(pin(TripRole.Guest, { pinned: true })).rejects.toBeInstanceOf(
      ActivityPinForbiddenError,
    );
  });

  it("writes nothing for a Guest", async () => {
    const fake = stubStore({ [ACTIVITY_PATH]: { name: "Ferry ride" } });

    await expect(pin(TripRole.Guest, { pinned: true })).rejects.toThrow();

    expect(fake.transaction.update).not.toHaveBeenCalled();
  });

  it("rejects a missing activity with NotFoundError", async () => {
    stubStore({});

    await expect(
      pin(TripRole.Planner, { pinned: true }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
