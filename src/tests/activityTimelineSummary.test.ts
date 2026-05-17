import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";

describe("activity timeline summary", () => {
  it("counts total, success, blocked, and failed", () => {
    const repository = createMockAutomationHubRepository();
    repository.approveLead("lead-manual-001");
    repository.attemptEnableHighRiskAutoExecute("policy-email-analysis-nova");
    repository.addActivityTimelineItem({
      entity_type: "automation_task",
      entity_id: "task-email-analysis-001",
      event_type: "mock_failed_audit_event",
      actor_type: "system",
      actor_id: "test",
      summary: "Mock failed audit event",
      result: "failed"
    });

    const summary = repository.getActivityTimelineSummary();
    expect(summary.total).toBe(repository.getActivityTimelineItems().length);
    expect(summary.success_count).toBeGreaterThan(0);
    expect(summary.blocked_count).toBeGreaterThan(0);
    expect(summary.failed_count).toBeGreaterThan(0);
  });

  it("counts high risk and human approval items", () => {
    const repository = createMockAutomationHubRepository();
    repository.attemptEnableHighRiskAutoExecute("policy-email-analysis-nova");

    const summary = repository.getActivityTimelineSummary();
    expect(summary.high_risk_count).toBeGreaterThan(0);
    expect(summary.human_approval_count).toBeGreaterThan(0);
  });

  it("returns grouped counts", () => {
    const repository = createMockAutomationHubRepository();
    repository.approveLead("lead-manual-001");
    repository.attemptEnableHighRiskAutoExecute("policy-email-analysis-nova");

    const summary = repository.getActivityTimelineSummary();
    expect(summary.by_entity_type.lead).toBeGreaterThan(0);
    expect(summary.by_entity_type.agent_routing_policy).toBeGreaterThan(0);
    expect(summary.by_blockedBy.safety).toBeGreaterThan(0);
    expect(summary.by_actor_type.human).toBeGreaterThan(0);
  });
});
