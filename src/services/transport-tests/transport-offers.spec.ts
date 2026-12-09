import { beforeEach, describe, expect, it, vi } from "vitest";
import { TransportationStatus } from "@/lib/types/transportation";
import { TripRole } from "@/lib/types/trip";
import { NotFoundError, ValidationError } from "../errors";
import { makeTransportFakeDb } from "./transport-fake-db";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));
vi.mock("firebase-admin/firestore", async (importActual) => ({
  ...(await importActual<typeof import("firebase-admin/firestore")>()),
  FieldValue: (await import("../lodging-tests/lodging-fake-db")).fakeFieldValue,
}));
vi.mock("../notify-offer", () => ({
  writeNotificationsForTransportOffer: vi.fn(() => Promise.resolve()),
}));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { writeNotificationsForTransportOffer } from "../notify-offer";
import { getSeatOfferCandidates, setSeatOffer } from "../transport-offers";

const DRIVER = {
  direction: "there",
  offeredToUids: ["uid-a"],
  routeName: "",
  seatCount: 2,
  status: TransportationStatus.DrivingWithSeats,
  uid: "uid-driver",
};

function needsRide(uid: string, direction = "there") {
  return {
    direction,
    status: TransportationStatus.NeedTransportation,
    uid,
  };
}

function useFakeDb(transportation: Record<string, Record<string, unknown>>) {
  const fake = makeTransportFakeDb({
    members: {
      "uid-a": { role: TripRole.Guest },
      "uid-b": { role: TripRole.Planner },
      "uid-driver": { role: TripRole.Guest },
    },
    nonAccountMembers: ["na-riley"],
    transportation,
  });
  vi.mocked(getAdminFirestore).mockReturnValue(
    fake.db as unknown as ReturnType<typeof getAdminFirestore>,
  );
  return fake;
}

beforeEach(() => {
  vi.mocked(writeNotificationsForTransportOffer).mockClear();
});

describe("getSeatOfferCandidates", () => {
  it("offers seats to account members, Planners included, who need a ride", async () => {
    useFakeDb({
      "na-riley_there": needsRide("na-riley"),
      "uid-a_there": needsRide("uid-a"),
      "uid-b_there": needsRide("uid-b"),
      "uid-driver_there": DRIVER,
    });
    const { candidateUids } = await getSeatOfferCandidates(
      "uid-driver",
      "trip-1",
      "there",
    );
    expect(candidateUids.sort()).toEqual(["uid-a", "uid-b"]);
  });

  it("only counts members needing a ride in the same direction", async () => {
    useFakeDb({
      "uid-a_home": needsRide("uid-a", "home"),
      "uid-driver_there": DRIVER,
    });
    const { candidateUids } = await getSeatOfferCandidates(
      "uid-driver",
      "trip-1",
      "there",
    );
    expect(candidateUids).toEqual([]);
  });

  it("drops stale offers to members who no longer need a ride", async () => {
    useFakeDb({ "uid-driver_there": DRIVER });
    const { offeredToUids } = await getSeatOfferCandidates(
      "uid-driver",
      "trip-1",
      "there",
    );
    expect(offeredToUids).toEqual([]);
  });

  it("requires the driver to have an entry", async () => {
    useFakeDb({});
    await expect(
      getSeatOfferCandidates("uid-driver", "trip-1", "there"),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("requires the driver to be offering seats", async () => {
    useFakeDb({
      "uid-driver_there": {
        ...DRIVER,
        status: TransportationStatus.Driving,
      },
    });
    await expect(
      getSeatOfferCandidates("uid-driver", "trip-1", "there"),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});

describe("setSeatOffer", () => {
  it("replaces the driver's offers", async () => {
    const { transportation } = useFakeDb({
      "uid-a_there": needsRide("uid-a"),
      "uid-b_there": needsRide("uid-b"),
      "uid-driver_there": DRIVER,
    });
    await setSeatOffer("uid-driver", "trip-1", "there", ["uid-b"]);
    expect(transportation.get("uid-driver_there")?.["offeredToUids"]).toEqual([
      "uid-b",
    ]);
  });

  it("rejects a new offer to someone who doesn't need a ride", async () => {
    useFakeDb({ "uid-driver_there": { ...DRIVER, offeredToUids: [] } });
    await expect(
      setSeatOffer("uid-driver", "trip-1", "there", ["uid-b"], []),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("keeps an earlier offer to someone who no longer needs a ride", async () => {
    // DRIVER already offered uid-a, who has no need-ride entry any more.
    const { transportation } = useFakeDb({
      "uid-b_there": needsRide("uid-b"),
      "uid-driver_there": DRIVER,
    });
    await setSeatOffer(
      "uid-driver",
      "trip-1",
      "there",
      ["uid-a", "uid-b"],
      ["uid-a"],
    );
    expect(transportation.get("uid-driver_there")?.["offeredToUids"]).toEqual([
      "uid-a",
      "uid-b",
    ]);
  });

  it("keeps a decline made after the picker loaded", async () => {
    // The picker loaded with uid-a offered; uid-a then declined.
    const { transportation } = useFakeDb({
      "uid-a_there": needsRide("uid-a"),
      "uid-b_there": needsRide("uid-b"),
      "uid-driver_there": { ...DRIVER, offeredToUids: [] },
    });
    await setSeatOffer(
      "uid-driver",
      "trip-1",
      "there",
      ["uid-a", "uid-b"],
      ["uid-a"],
    );
    expect(transportation.get("uid-driver_there")?.["offeredToUids"]).toEqual([
      "uid-b",
    ]);
  });

  it("removes only the offers the driver unticked", async () => {
    const { transportation } = useFakeDb({
      "uid-a_there": needsRide("uid-a"),
      "uid-b_there": needsRide("uid-b"),
      "uid-driver_there": { ...DRIVER, offeredToUids: ["uid-a", "uid-b"] },
    });
    await setSeatOffer("uid-driver", "trip-1", "there", ["uid-b"], ["uid-a"]);
    expect(transportation.get("uid-driver_there")?.["offeredToUids"]).toEqual([
      "uid-b",
    ]);
  });

  it("notifies only newly offered members", async () => {
    useFakeDb({
      "uid-a_there": needsRide("uid-a"),
      "uid-b_there": needsRide("uid-b"),
      "uid-driver_there": DRIVER,
    });
    await setSeatOffer("uid-driver", "trip-1", "there", ["uid-a", "uid-b"]);
    expect(writeNotificationsForTransportOffer).toHaveBeenCalledWith(
      "trip-1",
      "Ride there",
      ["uid-b"],
    );
  });

  it("still saves when the notification fails", async () => {
    vi.mocked(writeNotificationsForTransportOffer).mockRejectedValueOnce(
      new Error("down"),
    );
    const { transportation } = useFakeDb({
      "uid-b_there": needsRide("uid-b"),
      "uid-driver_there": DRIVER,
    });
    await setSeatOffer("uid-driver", "trip-1", "there", ["uid-b"]);
    expect(transportation.get("uid-driver_there")?.["offeredToUids"]).toEqual([
      "uid-b",
    ]);
  });
});
