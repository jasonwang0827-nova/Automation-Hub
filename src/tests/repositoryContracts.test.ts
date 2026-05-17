import { describe, expect, it } from "vitest";
import { getRepositoryContractRequirements } from "../repositories/contracts";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";

describe("repository contracts", () => {
  it("requires mutations to return MutationResult", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.approveLead("lead-manual-001");

    expect(result).toMatchObject({
      status: "success",
      allowed: true
    });
    expect(result.entity).toBeTruthy();
    expect(result.timelineItem).toBeTruthy();
  });

  it("documents mandatory repository safety requirements", () => {
    const ids = getRepositoryContractRequirements().map((requirement) => requirement.id);

    expect(ids).toContain("mutation-result");
    expect(ids).toContain("workflow-guard");
    expect(ids).toContain("blocked-activity-timeline");
    expect(ids).toContain("high-risk-human-approval");
    expect(ids).toContain("no-direct-email-send");
    expect(ids).toContain("no-direct-openclaw-hubspot");
    expect(ids).toContain("hubspot-sync-boundary");
    expect(getRepositoryContractRequirements().every((requirement) => requirement.mandatory)).toBe(true);
  });
});
