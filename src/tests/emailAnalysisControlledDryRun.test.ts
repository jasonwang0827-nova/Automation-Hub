import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";

describe("email analysis controlled dry-run", () => {
  it("email_analysis task payload contains email and safety metadata", () => {
    const repository = createMockAutomationHubRepository();
    const service = createEmailIntelligenceService(repository);
    const mapped = service.mapEmailToLeadInbox("email-gmail-high-risk-001");
    const task = repository.getAutomationTasks().find((item) => item.id === mapped.entity?.automation_task_id);

    expect(task?.payload_json.subject).toBeTruthy();
    expect(task?.payload_json.from_email).toBeTruthy();
    expect(task?.payload_json.no_email_send).toBe(true);
    expect(task?.payload_json.no_hubspot_write).toBe(true);
  });

  it("mock controlled dry-run writes result_json without real OpenClaw execution", () => {
    const repository = createMockAutomationHubRepository();
    const service = createEmailIntelligenceService(repository);
    const mapped = service.mapEmailToLeadInbox("email-gmail-high-risk-001");
    const taskId = mapped.entity!.automation_task_id!;

    service.routePendingEmailAnalysisTask(taskId);
    const result = service.analyzeEmailTaskWithControlledDryRun(taskId, "profile-nova-local");

    expect(result.status).toBe("success");
    expect(result.entity?.result_json?.status).toBe("dry_run");
    expect((result.entity?.result_json?.result_json as Record<string, unknown>)?.real_openclaw_executed).toBe(false);
  });
});
