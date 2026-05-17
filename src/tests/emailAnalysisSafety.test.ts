import { describe, expect, it } from "vitest";
import { featureFlags } from "../config/featureFlags";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";

describe("email analysis safety", () => {
  it("does not send email or write HubSpot during end-to-end analysis", () => {
    const repository = createMockAutomationHubRepository();
    const service = createEmailIntelligenceService(repository);
    const hubSpotBefore = repository.getHubSpotSyncLogs().length;
    const mapped = service.mapEmailToLeadInbox("email-gmail-high-risk-001");

    service.processEmailAnalysisTaskEndToEnd(mapped.entity!.automation_task_id!, "profile-nova-local");

    expect(featureFlags.enableRealEmailSend).toBe(false);
    expect(repository.getHubSpotSyncLogs().length).toBe(hubSpotBefore);
    expect(repository.getActivityTimelineItems({ action: "mail_send_attempt_blocked" }).length).toBe(0);
  });

  it("writes analysis, draft, and follow-up timeline actions", () => {
    const repository = createMockAutomationHubRepository();
    const service = createEmailIntelligenceService(repository);
    const mapped = service.mapEmailToLeadInbox("email-gmail-high-risk-001");

    service.processEmailAnalysisTaskEndToEnd(mapped.entity!.automation_task_id!, "profile-nova-local");

    expect(repository.getActivityTimelineItems({ action: "email_analysis_result_created" }).length).toBeGreaterThan(0);
    expect(repository.getActivityTimelineItems({ action: "email_reply_draft_created" }).length).toBeGreaterThan(0);
    expect(repository.getActivityTimelineItems({ action: "email_follow_up_task_created" }).length).toBeGreaterThan(0);
  });
});
