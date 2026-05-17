import { describe, expect, it } from "vitest";
import { renderActivityTimelinePage } from "../pages/activityTimelinePage";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("activity timeline audit view", () => {
  it("filters blocked timeline items", () => {
    const repository = createMockAutomationHubRepository();
    repository.markTaskCompleted("task-email-analysis-001", { ok: true });

    const blocked = repository.getActivityTimelineItems({ result: "blocked" });
    expect(blocked.length).toBeGreaterThan(0);
    expect(blocked.every((item) => item.result === "blocked")).toBe(true);
  });

  it("filters by entity_type for task, lead, and policy", () => {
    const repository = createMockAutomationHubRepository();
    repository.approveLead("lead-manual-001");
    repository.markTaskCompleted("task-email-analysis-001", { ok: true });
    repository.attemptEnableHighRiskAutoExecute("policy-email-analysis-nova");

    expect(repository.getActivityTimelineItems({ entity_type: "automation_task" }).length).toBeGreaterThan(0);
    expect(repository.getActivityTimelineItems({ entity_type: "lead" }).length).toBeGreaterThan(0);
    expect(repository.getActivityTimelineItems({ entity_type: "agent_routing_policy" }).length).toBeGreaterThan(0);
  });

  it("renders summary cards and blocked reasons in the page", () => {
    const store = createAutomationHubStore();
    store.attemptEnableHighRiskAutoExecute("policy-email-analysis-nova");

    const html = renderActivityTimelinePage(store);
    expect(html).toContain("总操作数");
    expect(html).toContain("被阻止数");
    expect(html).toContain("高风险数");
    expect(html).toContain("高风险自动执行在当前阶段被安全规则阻止");
    expect(html).toContain("需要人工审批");
  });

  it("supports store filter state when rendering audit view", () => {
    const store = createAutomationHubStore();
    store.attemptEnableHighRiskAutoExecute("policy-email-analysis-nova");
    store.setActivityTimelineFilter("result", "blocked");

    const html = renderActivityTimelinePage(store);
    expect(html).toContain("当前结果：");
    expect(html).toContain("被阻止");
  });
});
