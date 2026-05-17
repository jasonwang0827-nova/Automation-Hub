import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";

function createPendingEmailAnalysisTask() {
  const repository = createMockAutomationHubRepository();
  const service = createEmailIntelligenceService(repository);
  const mapped = service.mapEmailToLeadInbox("email-gmail-high-risk-001");
  const taskId = mapped.entity?.automation_task_id;
  if (!taskId) throw new Error("Expected email_analysis task");
  return { repository, service, taskId };
}

describe("email analysis routing", () => {
  it("pending email_analysis task can be assigned to nova", () => {
    const { repository, service, taskId } = createPendingEmailAnalysisTask();
    const result = service.routePendingEmailAnalysisTask(taskId);
    const nova = repository.getAutomationAgents().find((agent) => agent.agent_name === "nova");

    expect(result.status).toBe("success");
    expect(result.entity?.assigned_agent_id).toBe(nova?.id);
    expect(result.entity?.task_status).toBe("assigned");
    expect(repository.getActivityTimelineItems({ action: "email_analysis_task_routed" }).length).toBeGreaterThan(0);
  });
});
