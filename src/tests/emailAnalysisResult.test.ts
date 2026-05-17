import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";

describe("email analysis result", () => {
  it("controlled dry-run result can generate EmailAnalysisResult", () => {
    const repository = createMockAutomationHubRepository();
    const service = createEmailIntelligenceService(repository);
    const mapped = service.mapEmailToLeadInbox("email-gmail-high-risk-001");
    const taskId = mapped.entity!.automation_task_id!;

    service.routePendingEmailAnalysisTask(taskId);
    const dryRun = service.analyzeEmailTaskWithControlledDryRun(taskId, "profile-nova-local");
    const analysis = service.generateEmailAnalysisResult(taskId, dryRun.entity!.result_json!);

    expect(analysis.status).toBe("success");
    expect(analysis.entity?.automation_task_id).toBe(taskId);
    expect(analysis.entity?.agent_name).toBe("nova");
    expect(repository.getActivityTimelineItems({ action: "email_analysis_result_created" }).length).toBeGreaterThan(0);
  });
});
