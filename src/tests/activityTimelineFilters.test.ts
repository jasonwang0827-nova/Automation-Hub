import { describe, expect, it } from "vitest";
import { mockData } from "../data/mockData";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createTaskRouterService } from "../services/taskRouterService";

describe("activity timeline filters", () => {
  it("filters by blockedBy safety, lifecycle, permission, and mock_boundary", () => {
    const repository = createMockAutomationHubRepository();
    repository.attemptEnableHighRiskAutoExecute("policy-email-analysis-nova");
    repository.markTaskCompleted("task-email-analysis-001", { ok: true });

    const seed = structuredClone(mockData);
    seed.agent_routing_policies = seed.agent_routing_policies.map((policy) =>
      policy.task_type === "email_analysis" ? { ...policy, status: "inactive" } : policy
    );
    const permissionRepository = createMockAutomationHubRepository(seed);
    createTaskRouterService(permissionRepository).routeTask("task-email-analysis-001");

    const syncLog = repository.queueHubSpotSync("lead-openclaw-nova-001").entity!;
    const ready = repository.markHubSpotSyncReady(syncLog.id).entity!;
    repository.attemptHubSpotRealSync(ready.id);

    expect(repository.getActivityTimelineItems({ blockedBy: "safety" }).length).toBeGreaterThan(0);
    expect(repository.getActivityTimelineItems({ blockedBy: "lifecycle" }).length).toBeGreaterThan(0);
    expect(permissionRepository.getActivityTimelineItems({ blockedBy: "permission" }).length).toBeGreaterThan(0);
    expect(repository.getActivityTimelineItems({ blockedBy: "mock_boundary" }).length).toBeGreaterThan(0);
  });

  it("filters high risk and human approval items", () => {
    const repository = createMockAutomationHubRepository();
    repository.attemptEnableHighRiskAutoExecute("policy-email-analysis-nova");

    expect(repository.getActivityTimelineItems({ riskLevel: "high" }).length).toBeGreaterThan(0);
    expect(repository.getActivityTimelineItems({ requiresHumanApproval: true }).length).toBeGreaterThan(0);
  });

  it("filters by search keyword", () => {
    const repository = createMockAutomationHubRepository();
    repository.attemptEnableHighRiskAutoExecute("policy-email-analysis-nova");

    const results = repository.getActivityTimelineItems({ search: "高风险自动执行" });
    expect(results.length).toBeGreaterThan(0);
  });
});
