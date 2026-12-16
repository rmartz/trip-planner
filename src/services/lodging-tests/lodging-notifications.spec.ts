import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../members", () => ({ resolveDisplayNames: vi.fn() }));
vi.mock("../notify-offer", () => ({
  writeNotificationsForLodgingUpdate: vi.fn(),
}));

import {
  LODGING_NOTIFICATION_TITLES,
  notifyLodgingChange,
} from "../lodging-notifications";
import { resolveDisplayNames } from "../members";
import { writeNotificationsForLodgingUpdate } from "../notify-offer";

function makeStopRef(name: string | undefined) {
  return {
    get: () => Promise.resolve({ data: () => ({ name }) }),
  } as unknown as FirebaseFirestore.DocumentReference;
}

describe("notifyLodgingChange", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(resolveDisplayNames).mockResolvedValue({ "uid-guest": "Jordan" });
  });

  it("titles the notification with the actor's name and the stop", async () => {
    await notifyLodgingChange(
      "trip-1",
      makeStopRef("Seattle"),
      "uid-guest",
      ["uid-host"],
      LODGING_NOTIFICATION_TITLES.accepted,
    );
    expect(vi.mocked(writeNotificationsForLodgingUpdate)).toHaveBeenCalledWith(
      "trip-1",
      LODGING_NOTIFICATION_TITLES.accepted("Jordan", "Seattle"),
      ["uid-host"],
    );
  });

  it("falls back to a generic name when the actor has none", async () => {
    vi.mocked(resolveDisplayNames).mockResolvedValue({});
    await notifyLodgingChange(
      "trip-1",
      makeStopRef("Seattle"),
      "uid-guest",
      ["uid-host"],
      LODGING_NOTIFICATION_TITLES.declined,
    );
    expect(vi.mocked(writeNotificationsForLodgingUpdate)).toHaveBeenCalledWith(
      "trip-1",
      LODGING_NOTIFICATION_TITLES.declined(
        LODGING_NOTIFICATION_TITLES.unknownMember,
        "Seattle",
      ),
      ["uid-host"],
    );
  });

  it("sends nothing without recipients", async () => {
    await notifyLodgingChange(
      "trip-1",
      makeStopRef("Seattle"),
      "uid-host",
      [],
      LODGING_NOTIFICATION_TITLES.hostStopped,
    );
    expect(
      vi.mocked(writeNotificationsForLodgingUpdate),
    ).not.toHaveBeenCalled();
  });

  it("swallows a failed write so the lodging change still succeeds", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(writeNotificationsForLodgingUpdate).mockRejectedValue(
      new Error("boom"),
    );
    await expect(
      notifyLodgingChange(
        "trip-1",
        makeStopRef("Seattle"),
        "uid-guest",
        ["uid-host"],
        LODGING_NOTIFICATION_TITLES.left,
      ),
    ).resolves.toBeUndefined();
  });
});
