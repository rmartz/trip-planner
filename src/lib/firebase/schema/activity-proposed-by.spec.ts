import { describe, expect, it } from "vitest";
import { activityToFirebase, firebaseToActivity } from "./activity";

describe("activity proposedBy", () => {
  it("reads proposedBy when it is a string", () => {
    const activity = firebaseToActivity("act-1", "stop-1", "trip-1", {
      name: "Kayak tour",
      estimatedDurationMinutes: 150,
      proposedBy: "uid-proposer",
    });

    expect(activity.proposedBy).toBe("uid-proposer");
  });

  it("omits proposedBy when the stored value is not a string", () => {
    const activity = firebaseToActivity("act-1", "stop-1", "trip-1", {
      name: "Kayak tour",
      estimatedDurationMinutes: 150,
      proposedBy: 42,
    });

    expect("proposedBy" in activity).toBe(false);
  });

  it("omits proposedBy for activities that predate proposals", () => {
    const activity = firebaseToActivity("act-1", "stop-1", "trip-1", {
      name: "Kayak tour",
      estimatedDurationMinutes: 150,
    });

    expect("proposedBy" in activity).toBe(false);
  });

  it("writes proposedBy when defined", () => {
    const data = activityToFirebase(
      {
        name: "Kayak tour",
        estimatedDurationMinutes: 150,
        proposedBy: "uid-proposer",
      },
      "trip-1",
    );

    expect(data.proposedBy).toBe("uid-proposer");
  });

  it("does not write proposedBy when undefined", () => {
    const data = activityToFirebase(
      { name: "Kayak tour", estimatedDurationMinutes: 150 },
      "trip-1",
    );

    expect("proposedBy" in data).toBe(false);
  });

  it("round-trips proposedBy", () => {
    const activity = firebaseToActivity(
      "act-1",
      "stop-1",
      "trip-1",
      activityToFirebase(
        {
          name: "Kayak tour",
          estimatedDurationMinutes: 150,
          proposedBy: "uid-round-trip",
        },
        "trip-1",
      ),
    );

    expect(activity.proposedBy).toBe("uid-round-trip");
  });
});
