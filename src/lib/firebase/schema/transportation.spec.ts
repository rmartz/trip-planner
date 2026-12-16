import { describe, expect, it } from "vitest";
import { TransportationStatus } from "@/lib/types/transportation";
import {
  firebaseToTransportationEntry,
  isTransportDirection,
  transportationEntryId,
  transportationEntryToFirebase,
} from "./transportation";

const BASE = {
  direction: "home",
  routeName: "I-90 from Spokane",
  status: TransportationStatus.Driving,
  uid: "uid-1",
};

describe("transportationEntryId", () => {
  it("joins the member and direction", () => {
    expect(transportationEntryId("uid-1", "there")).toBe("uid-1_there");
  });
});

describe("isTransportDirection", () => {
  it("accepts a known direction", () => {
    expect(isTransportDirection("home")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isTransportDirection("leg-1")).toBe(false);
  });
});

describe("firebaseToTransportationEntry — identifiers", () => {
  it("maps entryId, uid and direction", () => {
    expect(firebaseToTransportationEntry("uid-1_home", BASE)).toMatchObject({
      direction: "home",
      entryId: "uid-1_home",
      uid: "uid-1",
    });
  });

  it("skips a legacy leg-keyed entry without a direction", () => {
    expect(
      firebaseToTransportationEntry("entry-1", {
        legId: "leg-1",
        status: TransportationStatus.Driving,
        uid: "uid-1",
      }),
    ).toBeUndefined();
  });

  it("skips an entry without a uid", () => {
    expect(
      firebaseToTransportationEntry("entry-1", { direction: "there" }),
    ).toBeUndefined();
  });
});

describe("firebaseToTransportationEntry — status", () => {
  it("maps a known status", () => {
    expect(
      firebaseToTransportationEntry("e", {
        ...BASE,
        status: TransportationStatus.RidingWith,
      })?.status,
    ).toBe(TransportationStatus.RidingWith);
  });

  it("falls back to NeedTransportation for an unknown status", () => {
    expect(
      firebaseToTransportationEntry("e", { ...BASE, status: "teleporting" })
        ?.status,
    ).toBe(TransportationStatus.NeedTransportation);
  });
});

describe("firebaseToTransportationEntry — optional fields", () => {
  it("maps routeName", () => {
    expect(firebaseToTransportationEntry("e", BASE)?.routeName).toBe(
      "I-90 from Spokane",
    );
  });

  it("falls back to an empty routeName", () => {
    expect(
      firebaseToTransportationEntry("e", { ...BASE, routeName: undefined })
        ?.routeName,
    ).toBe("");
  });

  it("maps seatCount", () => {
    expect(
      firebaseToTransportationEntry("e", { ...BASE, seatCount: 3 })?.seatCount,
    ).toBe(3);
  });

  it("maps ridingWithUid", () => {
    expect(
      firebaseToTransportationEntry("e", { ...BASE, ridingWithUid: "uid-d" })
        ?.ridingWithUid,
    ).toBe("uid-d");
  });

  it("maps offeredToUids of strings", () => {
    expect(
      firebaseToTransportationEntry("e", {
        ...BASE,
        offeredToUids: ["uid-a", "uid-b"],
      })?.offeredToUids,
    ).toEqual(["uid-a", "uid-b"]);
  });

  it("drops offeredToUids holding a non-string", () => {
    expect(
      firebaseToTransportationEntry("e", { ...BASE, offeredToUids: ["a", 1] })
        ?.offeredToUids,
    ).toBeUndefined();
  });
});

describe("transportationEntryToFirebase", () => {
  it("writes uid, direction, status and routeName", () => {
    expect(
      transportationEntryToFirebase({
        direction: "there",
        routeName: "Ferry",
        status: TransportationStatus.FlyingOrOther,
        uid: "uid-2",
      }),
    ).toEqual({
      direction: "there",
      routeName: "Ferry",
      status: TransportationStatus.FlyingOrOther,
      uid: "uid-2",
    });
  });

  it("writes seat fields when present", () => {
    expect(
      transportationEntryToFirebase({
        direction: "there",
        offeredToUids: ["uid-a"],
        routeName: "",
        seatCount: 2,
        status: TransportationStatus.DrivingWithSeats,
        uid: "uid-2",
      }),
    ).toMatchObject({ offeredToUids: ["uid-a"], seatCount: 2 });
  });

  it("writes ridingWithUid when present", () => {
    expect(
      transportationEntryToFirebase({
        direction: "home",
        ridingWithUid: "uid-d",
        routeName: "",
        status: TransportationStatus.RidingWith,
        uid: "uid-2",
      }).ridingWithUid,
    ).toBe("uid-d");
  });
});
