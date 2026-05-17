import { describe, expect, it } from "vitest";
import { canTransitionHubSpotSync } from "../workflows/hubSpotSyncWorkflow";

describe("HubSpot sync workflow", () => {
  it("blocks synced success in the current mock-only phase", () => {
    expect(canTransitionHubSpotSync("ready", "synced")).toMatchObject({
      allowed: false,
      blockedBy: "mock_boundary"
    });
  });

  it("allows queued -> ready -> mock_blocked", () => {
    expect(canTransitionHubSpotSync("queued", "ready").allowed).toBe(true);
    expect(canTransitionHubSpotSync("ready", "mock_blocked").allowed).toBe(true);
  });
});
