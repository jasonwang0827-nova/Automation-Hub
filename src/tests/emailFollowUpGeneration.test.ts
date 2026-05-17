import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";

function createAnalysisFor(emailId: string) {
  const repository = createMockAutomationHubRepository();
  const service = createEmailIntelligenceService(repository);
  const mapped = service.mapEmailToLeadInbox(emailId);
  const taskId = mapped.entity!.automation_task_id!;
  service.routePendingEmailAnalysisTask(taskId);
  const dryRun = service.analyzeEmailTaskWithControlledDryRun(taskId, "profile-nova-local");
  const analysis = service.generateEmailAnalysisResult(taskId, dryRun.entity!.result_json!);
  return { repository, service, analysis };
}

describe("email follow-up generation", () => {
  it("analysis can generate follow-up task", () => {
    const { repository, service, analysis } = createAnalysisFor("email-gmail-high-risk-001");
    const followUp = service.generateFollowUpFromAnalysis(analysis.entity!.id);

    expect(followUp.status).toBe("success");
    expect(repository.getActivityTimelineItems({ action: "email_follow_up_task_created" }).length).toBeGreaterThan(0);
  });

  it("quote class email follow-up defaults to 3 days", () => {
    const { service, analysis } = createAnalysisFor("email-gmail-high-risk-001");
    analysis.entity!.category = "sales_inquiry";
    const before = Date.now();
    const followUp = service.generateFollowUpFromAnalysis(analysis.entity!.id);
    const due = new Date(followUp.entity!.due_at!).getTime();

    expect(due - before).toBeGreaterThan(2.5 * 86400000);
  });

  it("complaint class email follow-up defaults within 1 day", () => {
    const { service, analysis } = createAnalysisFor("email-gmail-high-risk-001");
    analysis.entity!.category = "complaint";
    const before = Date.now();
    const followUp = service.generateFollowUpFromAnalysis(analysis.entity!.id);
    const due = new Date(followUp.entity!.due_at!).getTime();

    expect(due - before).toBeLessThanOrEqual(1.1 * 86400000);
  });
});
