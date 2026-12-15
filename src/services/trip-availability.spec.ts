import { beforeEach, describe, expect, it, vi } from "vitest";
import { TripRole } from "@/lib/types/trip";
import { NotTripMemberError } from "./errors";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));
vi.mock("@/services/trips", () => ({ getTripMemberRole: vi.fn() }));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { getTripMemberRole } from "@/services/trips";
import {
  getTripAvailability,
  setMyTripAvailability,
} from "./trip-availability";

const get = vi.fn();
const set = vi.fn();
const availabilityDoc = vi.fn();
const availabilityCollection = vi.fn();
const tripDoc = vi.fn();
const tripsCollection = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getAdminFirestore).mockReturnValue({
    collection: tripsCollection,
  } as unknown as ReturnType<typeof getAdminFirestore>);
  tripsCollection.mockReturnValue({ doc: tripDoc });
  tripDoc.mockReturnValue({ collection: availabilityCollection });
  availabilityCollection.mockReturnValue({ get, doc: availabilityDoc });
  availabilityDoc.mockReturnValue({ set });
});

describe("getTripAvailability", () => {
  it("maps each availability doc to a TripAvailability keyed by doc id", async () => {
    get.mockResolvedValue({
      docs: [
        { id: "uid-jordan", data: () => ({ availableDates: ["2026-01-05"] }) },
      ],
    });

    const result = await getTripAvailability("trip-7");

    expect(result).toEqual([
      { uid: "uid-jordan", tripId: "trip-7", availableDates: ["2026-01-05"] },
    ]);
  });
});

describe("setMyTripAvailability", () => {
  it("lets a Guest write their own availability doc", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Guest);

    await setMyTripAvailability("uid-guest", "trip-7", ["2026-01-05"]);

    expect(availabilityDoc).toHaveBeenCalledWith("uid-guest");
  });

  it("stores the dates de-duplicated and sorted", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(TripRole.Planner);

    await setMyTripAvailability("uid-planner", "trip-7", [
      "2026-01-07",
      "2026-01-05",
      "2026-01-07",
    ]);

    expect(set).toHaveBeenCalledWith({
      availableDates: ["2026-01-05", "2026-01-07"],
    });
  });

  it("throws NotTripMemberError and writes nothing for a non-member", async () => {
    vi.mocked(getTripMemberRole).mockResolvedValue(undefined);

    await expect(
      setMyTripAvailability("uid-outsider", "trip-7", ["2026-01-05"]),
    ).rejects.toBeInstanceOf(NotTripMemberError);
    expect(set).not.toHaveBeenCalled();
  });
});
