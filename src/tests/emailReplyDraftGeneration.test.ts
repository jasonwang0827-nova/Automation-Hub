import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";

function makeAnalysis() {
  const repository = createMockAutomationHubRepository();
  const service = createEmailIntelligenceService(repository);
  const mapped = service.mapEmailToLeadInbox("email-gmail-high-risk-001");
  const taskId = mapped.entity!.automation_task_id!;
  service.routePendingEmailAnalysisTask(taskId);
  const dryRun = service.analyzeEmailTaskWithControlledDryRun(taskId, "profile-nova-local");
  const analysis = service.generateEmailAnalysisResult(taskId, dryRun.entity!.result_json!);
  return { repository, service, analysis };
}

describe("email reply draft generation", () => {
  it("EmailAnalysisResult creates pending_review draft", () => {
    const { service, analysis } = makeAnalysis();
    const draft = service.generateReplyDraftFromAnalysis(analysis.entity!.id);

    expect(draft.entity?.draft_status).toBe("pending_review");
    expect(draft.entity?.human_approval_required).toBe(true);
  });

  it("high-risk draft cannot auto approve", () => {
    const { repository, service, analysis } = makeAnalysis();
    const draft = service.generateReplyDraftFromAnalysis(analysis.entity!.id);
    const approved = repository.approveDraft(draft.entity!.id);

    expect(approved.status).toBe("blocked");
    expect(approved.requiresHumanApproval).toBe(true);
  });
});
