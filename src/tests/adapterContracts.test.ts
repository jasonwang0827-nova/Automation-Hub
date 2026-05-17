import { describe, expect, it } from "vitest";
import { getAdapterContractRequirements } from "../adapters/types";
import { mockEmailAdapter } from "../adapters/mockEmailAdapter";
import { mockOpenClawAdapter } from "../adapters/mockOpenClawAdapter";

describe("adapter contracts", () => {
  it("does not allow direct real email sending through the adapter contract", () => {
    const result = mockEmailAdapter.sendEmail();

    expect(mockEmailAdapter.isMock).toBe(true);
    expect(mockEmailAdapter.supportsDryRun).toBe(true);
    expect(result.status).toBe("blocked");
    expect(result.blocked).toBe(true);
    expect(result.reason).toContain("automatic email sending is disabled");
  });

  it("does not allow OpenClaw to directly update HubSpot", () => {
    const result = mockOpenClawAdapter.directHubSpotUpdate();

    expect(mockOpenClawAdapter.isMock).toBe(true);
    expect(mockOpenClawAdapter.supportsDryRun).toBe(true);
    expect(result.status).toBe("blocked");
    expect(result.blocked).toBe(true);
    expect(result.reason).toContain("OpenClaw cannot update HubSpot");
  });

  it("documents mandatory adapter safety requirements", () => {
    const ids = getAdapterContractRequirements().map((requirement) => requirement.id);

    expect(ids).toContain("structured-results");
    expect(ids).toContain("mock-or-dry-run-mode");
    expect(ids).toContain("email-send-approval-boundary");
    expect(ids).toContain("hubspot-service-boundary");
    expect(ids).toContain("openclaw-task-boundary");
    expect(ids).toContain("openclaw-no-direct-hubspot");
    expect(getAdapterContractRequirements().every((requirement) => requirement.mandatory)).toBe(true);
  });
});
