import { describe, expect, it, vi } from "vitest";
import { TransportationStatus } from "@/lib/types/transportation";
import { TripRole } from "@/lib/types/trip";
import { NotFoundError, PlannerOnlyError, ValidationError } from "../errors";
import { makeTransportFakeDb } from "./transport-fake-db";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));
vi.mock("firebase-admin/firestore", async (importActual) => ({
  ...(await importActual<typeof import("firebase-admin/firestore")>()),
  FieldValue: (await import("../lodging-tests/lodging-fake-db")).fakeFieldValue,
}));

import { getAdminFirestore } from "@/lib/firebase/admin";
import {
  respondToSeatOffer,
  setMemberSortedOwnTransport,
  setOwnTransportStatus,
} from "../transport-status";

const DRIVER = {
  direction: "there",
  offeredToUids: ["uid-rider"],
  routeName: "I-90",
  seatCount: 1,
  status: TransportationStatus.DrivingWithSeats,
  uid: "uid-driver",
};
const NEEDS_RIDE = {
  direction: "there",
  routeName: "",
  status: TransportationStatus.NeedTransportation,
  uid: "uid-rider",
};
const RIDING = {
  ...NEEDS_RIDE,
  ridingWithUid: "uid-driver",
  status: TransportationStatus.RidingWith,
};

function useFakeDb(transportation: Record<string, Record<string, unknown>>) {
  const fake = makeTransportFakeDb({
    members: {
      "uid-driver": { role: TripRole.Guest },
      "uid-planner": { role: TripRole.Planner },
      "uid-rider": { role: TripRole.Guest },
    },
    nonAccountMembers: ["na-riley"],
    transportation,
  });
  vi.mocked(getAdminFirestore).mockReturnValue(
    fake.db as unknown as ReturnType<typeof getAdminFirestore>,
  );
  return fake;
}

describe("setOwnTransportStatus", () => {
  it("writes the entry keyed by member and direction", async () => {
    const { transportation } = useFakeDb({});
    await setOwnTransportStatus("uid-rider", "trip-1", "home", {
      status: TransportationStatus.FlyingOrOther,
    });
    expect(transportation.get("uid-rider_home")).toMatchObject({
      direction: "home",
      status: TransportationStatus.FlyingOrOther,
      uid: "uid-rider",
    });
  });

  it("rejects offering seats without a valid seat count", async () => {
    useFakeDb({});
    await expect(
      setOwnTransportStatus("uid-driver", "trip-1", "there", {
        seatCount: 9,
        status: TransportationStatus.DrivingWithSeats,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("refuses fewer seats than riders already in the car", async () => {
    useFakeDb({
      "uid-driver_there": { ...DRIVER, seatCount: 2 },
      "uid-rider_there": RIDING,
      "uid-planner_there": { ...RIDING, uid: "uid-planner" },
    });
    await expect(
      setOwnTransportStatus("uid-driver", "trip-1", "there", {
        seatCount: 1,
        status: TransportationStatus.DrivingWithSeats,
      }),
    ).rejects.toThrow("You already have 2 riders in your car");
  });

  it("keeps existing offers while still offering seats", async () => {
    const { transportation } = useFakeDb({ "uid-driver_there": DRIVER });
    await setOwnTransportStatus("uid-driver", "trip-1", "there", {
      seatCount: 2,
      status: TransportationStatus.DrivingWithSeats,
    });
    expect(transportation.get("uid-driver_there")?.["offeredToUids"]).toEqual([
      "uid-rider",
    ]);
  });

  it("sends riders back to needing a ride when the driver stops offering", async () => {
    const { transportation } = useFakeDb({
      "uid-driver_there": DRIVER,
      "uid-rider_there": RIDING,
    });
    await setOwnTransportStatus("uid-driver", "trip-1", "there", {
      status: TransportationStatus.Driving,
    });
    expect(transportation.get("uid-rider_there")?.["status"]).toBe(
      TransportationStatus.NeedTransportation,
    );
  });

  it("recomputes the trip's transport gap", async () => {
    const { tripUpdates } = useFakeDb({});
    await setOwnTransportStatus("uid-rider", "trip-1", "there", {
      status: TransportationStatus.NeedTransportation,
    });
    expect(tripUpdates.at(-1)).toEqual({ transportGapCount: 1 });
  });
});

describe("respondToSeatOffer", () => {
  it("puts the rider in the driver's car on accept", async () => {
    const { transportation } = useFakeDb({
      "uid-driver_there": DRIVER,
      "uid-rider_there": NEEDS_RIDE,
    });
    await respondToSeatOffer(
      "uid-rider",
      "trip-1",
      "there",
      "uid-driver",
      true,
    );
    expect(transportation.get("uid-rider_there")).toMatchObject({
      ridingWithUid: "uid-driver",
      status: TransportationStatus.RidingWith,
    });
  });

  it("rejects a seat the rider was not offered", async () => {
    useFakeDb({
      "uid-driver_there": { ...DRIVER, offeredToUids: [] },
      "uid-rider_there": NEEDS_RIDE,
    });
    await expect(
      respondToSeatOffer("uid-rider", "trip-1", "there", "uid-driver", true),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects claiming a seat in a full car", async () => {
    useFakeDb({
      "uid-driver_there": { ...DRIVER, offeredToUids: ["uid-rider", "x"] },
      "uid-rider_there": NEEDS_RIDE,
      x_there: { ...RIDING, uid: "x" },
    });
    await expect(
      respondToSeatOffer("uid-rider", "trip-1", "there", "uid-driver", true),
    ).rejects.toThrow("This car is full");
  });

  it("withdraws the offer on decline", async () => {
    const { transportation } = useFakeDb({
      "uid-driver_there": DRIVER,
      "uid-rider_there": NEEDS_RIDE,
    });
    await respondToSeatOffer(
      "uid-rider",
      "trip-1",
      "there",
      "uid-driver",
      false,
    );
    expect(transportation.get("uid-driver_there")?.["offeredToUids"]).toEqual(
      [],
    );
  });

  it("lets a rider leave a car even after the offer was withdrawn", async () => {
    const { transportation } = useFakeDb({
      "uid-driver_there": { ...DRIVER, offeredToUids: [] },
      "uid-rider_there": RIDING,
    });
    await respondToSeatOffer(
      "uid-rider",
      "trip-1",
      "there",
      "uid-driver",
      false,
    );
    expect(transportation.get("uid-rider_there")?.["status"]).toBe(
      TransportationStatus.NeedTransportation,
    );
  });
});

describe("setMemberSortedOwnTransport", () => {
  it("marks a non-account member as making their own way", async () => {
    const { transportation } = useFakeDb({});
    await setMemberSortedOwnTransport(
      "uid-planner",
      "trip-1",
      "home",
      "na-riley",
      true,
    );
    expect(transportation.get("na-riley_home")?.["status"]).toBe(
      TransportationStatus.FlyingOrOther,
    );
  });

  it("un-marking returns the member to no reply", async () => {
    const { transportation } = useFakeDb({
      "na-riley_home": {
        direction: "home",
        routeName: "",
        status: TransportationStatus.FlyingOrOther,
        uid: "na-riley",
      },
    });
    await setMemberSortedOwnTransport(
      "uid-planner",
      "trip-1",
      "home",
      "na-riley",
      false,
    );
    expect(transportation.has("na-riley_home")).toBe(false);
  });

  it("is Planner-only", async () => {
    useFakeDb({});
    await expect(
      setMemberSortedOwnTransport(
        "uid-rider",
        "trip-1",
        "home",
        "na-riley",
        true,
      ),
    ).rejects.toBeInstanceOf(PlannerOnlyError);
  });

  it("rejects an unknown non-account member", async () => {
    useFakeDb({});
    await expect(
      setMemberSortedOwnTransport(
        "uid-planner",
        "trip-1",
        "home",
        "uid-rider",
        true,
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
