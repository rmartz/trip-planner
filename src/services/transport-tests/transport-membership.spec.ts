import { describe, expect, it, vi } from "vitest";
import { TransportationStatus } from "@/lib/types/transportation";
import { TripRole } from "@/lib/types/trip";
import { makeTransportFakeDb } from "./transport-fake-db";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));
vi.mock("firebase-admin/firestore", async (importActual) => ({
  ...(await importActual<typeof import("firebase-admin/firestore")>()),
  FieldValue: (await import("../lodging-tests/lodging-fake-db")).fakeFieldValue,
}));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { removeMemberTransport } from "../transport-membership";

const DRIVER = {
  direction: "there",
  offeredToUids: ["uid-gone", "uid-other"],
  routeName: "I-90",
  seatCount: 3,
  status: TransportationStatus.DrivingWithSeats,
  uid: "uid-driver",
};
const RIDING_WITH_DRIVER = {
  direction: "there",
  ridingWithUid: "uid-driver",
  routeName: "",
  status: TransportationStatus.RidingWith,
  uid: "uid-gone",
};
const GONE_DRIVER = {
  direction: "home",
  offeredToUids: ["uid-rider"],
  routeName: "I-5",
  seatCount: 2,
  status: TransportationStatus.DrivingWithSeats,
  uid: "uid-gone",
};
const RIDING_WITH_GONE = {
  direction: "home",
  ridingWithUid: "uid-gone",
  routeName: "",
  status: TransportationStatus.RidingWith,
  uid: "uid-rider",
};

/** `uid-gone` has already been removed from the trip's members. */
function useFakeDb(transportation: Record<string, Record<string, unknown>>) {
  const fake = makeTransportFakeDb({
    members: {
      "uid-driver": { role: TripRole.Planner },
      "uid-other": { role: TripRole.Guest },
      "uid-rider": { role: TripRole.Guest },
    },
    transportation,
  });
  vi.mocked(getAdminFirestore).mockReturnValue(
    fake.db as unknown as ReturnType<typeof getAdminFirestore>,
  );
  const tripRef = fake.db.collection().doc() as unknown as Parameters<
    typeof removeMemberTransport
  >[0];
  return { ...fake, tripRef };
}

describe("removeMemberTransport — a rider leaves", () => {
  it("deletes the rider's entries in both directions", async () => {
    const { transportation, tripRef } = useFakeDb({
      "uid-gone_home": {
        direction: "home",
        routeName: "",
        status: TransportationStatus.FlyingOrOther,
        uid: "uid-gone",
      },
      "uid-gone_there": RIDING_WITH_DRIVER,
    });
    await removeMemberTransport(tripRef, "uid-gone");
    expect([...transportation.keys()]).toEqual([]);
  });

  it("frees their seat in the driver's car", async () => {
    const { tripRef, tripUpdates } = useFakeDb({
      "uid-driver_there": { ...DRIVER, seatCount: 1 },
      "uid-gone_there": RIDING_WITH_DRIVER,
      "uid-other_there": {
        direction: "there",
        routeName: "",
        status: TransportationStatus.NeedTransportation,
        uid: "uid-other",
      },
    });
    await removeMemberTransport(tripRef, "uid-gone");
    expect(tripUpdates).toEqual([{ transportGapCount: 0 }]);
  });
});

describe("removeMemberTransport — a driver offering seats leaves", () => {
  it("sends their riders back to needing a ride", async () => {
    const { transportation, tripRef } = useFakeDb({
      "uid-gone_home": GONE_DRIVER,
      "uid-rider_home": RIDING_WITH_GONE,
    });
    await removeMemberTransport(tripRef, "uid-gone");
    expect(transportation.get("uid-rider_home")?.["status"]).toBe(
      TransportationStatus.NeedTransportation,
    );
  });

  it("clears the riders' link to the removed driver", async () => {
    const { transportation, tripRef } = useFakeDb({
      "uid-gone_home": GONE_DRIVER,
      "uid-rider_home": RIDING_WITH_GONE,
    });
    await removeMemberTransport(tripRef, "uid-gone");
    expect(transportation.get("uid-rider_home")).not.toHaveProperty(
      "ridingWithUid",
    );
  });

  it("deletes the driver's entry", async () => {
    const { transportation, tripRef } = useFakeDb({
      "uid-gone_home": GONE_DRIVER,
      "uid-rider_home": RIDING_WITH_GONE,
    });
    await removeMemberTransport(tripRef, "uid-gone");
    expect(transportation.has("uid-gone_home")).toBe(false);
  });

  it("counts their riders in the gap again", async () => {
    const { tripRef, tripUpdates } = useFakeDb({
      "uid-gone_home": GONE_DRIVER,
      "uid-rider_home": RIDING_WITH_GONE,
    });
    await removeMemberTransport(tripRef, "uid-gone");
    expect(tripUpdates).toEqual([{ transportGapCount: 1 }]);
  });
});

describe("removeMemberTransport — a member who was offered a seat leaves", () => {
  it("drops them from the driver's offers", async () => {
    const { transportation, tripRef } = useFakeDb({
      "uid-driver_there": DRIVER,
    });
    await removeMemberTransport(tripRef, "uid-gone");
    expect(transportation.get("uid-driver_there")?.["offeredToUids"]).toEqual([
      "uid-other",
    ]);
  });

  it("leaves drivers who didn't offer them a seat untouched", async () => {
    const untouched = { ...DRIVER, offeredToUids: ["uid-other"] };
    const { transportation, tripRef } = useFakeDb({
      "uid-driver_there": untouched,
    });
    await removeMemberTransport(tripRef, "uid-gone");
    expect(transportation.get("uid-driver_there")).toEqual(untouched);
  });
});
