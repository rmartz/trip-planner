import { beforeEach, describe, expect, it, vi } from "vitest";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { TripRole } from "@/lib/types/trip";
import { ForbiddenError, NotFoundError, PlannerOnlyError } from "./errors";

vi.mock("@/lib/firebase/admin", () => ({ getAdminFirestore: vi.fn() }));

import { getAdminFirestore } from "@/lib/firebase/admin";
import { setMemberStay } from "./member-stay";

interface MockDbOptions {
  requesterRole?: TripRole;
  nonAccountExists?: boolean;
}

/** A trip running 2027-06-10 → 2027-06-15 (local midnight). */
function makeMockDb({ requesterRole, nonAccountExists }: MockDbOptions) {
  const memberUpdate = vi.fn();
  const nonAccountUpdate = vi.fn();
  const memberRef = { update: memberUpdate };
  const nonAccountRef = { update: nonAccountUpdate };

  const tripRef = {
    get: vi.fn(() =>
      Promise.resolve({
        exists: true,
        id: "trip-1",
        data: () => ({
          name: "Trip",
          startDate: Timestamp.fromDate(new Date(2027, 5, 10)),
          endDate: Timestamp.fromDate(new Date(2027, 5, 15)),
          createdAt: Timestamp.fromDate(new Date(2027, 0, 1)),
        }),
      }),
    ),
    collection: vi.fn((name: string) => ({
      doc: vi.fn(() => ({
        get: vi.fn(() =>
          Promise.resolve(
            name === "members"
              ? {
                  exists: requesterRole !== undefined,
                  ref: memberRef,
                  data: () => ({ role: requesterRole }),
                }
              : { exists: nonAccountExists ?? false, ref: nonAccountRef },
          ),
        ),
      })),
    })),
  };

  vi.mocked(getAdminFirestore).mockReturnValue({
    collection: vi.fn(() => ({ doc: vi.fn(() => tripRef) })),
  } as unknown as ReturnType<typeof getAdminFirestore>);

  return { memberUpdate, nonAccountUpdate };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("setMemberStay", () => {
  it("writes a member's own dates", async () => {
    const { memberUpdate } = makeMockDb({ requesterRole: TripRole.Guest });
    await setMemberStay("uid-1", "trip-1", "uid-1", {
      arrivalDate: "2027-06-11",
      departureDate: "2027-06-13",
    });
    expect(memberUpdate).toHaveBeenCalledWith({
      arrivalDate: "2027-06-11",
      departureDate: "2027-06-13",
    });
  });

  it("deletes dates that are absent", async () => {
    const { memberUpdate } = makeMockDb({ requesterRole: TripRole.Guest });
    await setMemberStay("uid-1", "trip-1", "uid-1", {
      arrivalDate: "2027-06-11",
    });
    expect(memberUpdate).toHaveBeenCalledWith({
      arrivalDate: "2027-06-11",
      departureDate: FieldValue.delete(),
    });
  });

  it("lets a Planner set a non-account member's dates", async () => {
    const { nonAccountUpdate } = makeMockDb({
      requesterRole: TripRole.Planner,
      nonAccountExists: true,
    });
    await setMemberStay("planner-uid", "trip-1", "nam-1", {
      departureDate: "2027-06-12",
    });
    expect(nonAccountUpdate).toHaveBeenCalledWith({
      arrivalDate: FieldValue.delete(),
      departureDate: "2027-06-12",
    });
  });

  it("rejects a Guest setting a non-account member's dates", async () => {
    makeMockDb({ requesterRole: TripRole.Guest, nonAccountExists: true });
    await expect(
      setMemberStay("uid-1", "trip-1", "nam-1", {}),
    ).rejects.toBeInstanceOf(PlannerOnlyError);
  });

  it("rejects setting another account member's dates", async () => {
    makeMockDb({ requesterRole: TripRole.Planner, nonAccountExists: false });
    await expect(
      setMemberStay("planner-uid", "trip-1", "uid-2", {}),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("rejects a requester who is not a member", async () => {
    makeMockDb({});
    await expect(
      setMemberStay("stranger", "trip-1", "stranger", {}),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects dates outside the trip", async () => {
    const { memberUpdate } = makeMockDb({ requesterRole: TripRole.Guest });
    await expect(
      setMemberStay("uid-1", "trip-1", "uid-1", { arrivalDate: "2027-06-09" }),
    ).rejects.toThrow("Dates must fall within the trip");
    expect(memberUpdate).not.toHaveBeenCalled();
  });
});
