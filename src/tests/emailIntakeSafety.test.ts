import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";
import { featureFlags } from "../config/featureFlags";

describe("email intake safety", () => {
  it("high-risk email does not create auto-approved draft", () => {
    const repository = createMockAutomationHubRepository();
    const before = repository.getAIReplyDrafts().filter((draft) => draft.draft_status === "approved").length;
    const service = createEmailIntelligenceService(repository);

    service.mapEmailToLeadInbox("email-gmail-high-risk-001");

    const after = repository.getAIReplyDrafts().filter((draft) => draft.draft_status === "approved").length;
    expect(after).toBe(before);
  });

  it("does not send email or write HubSpot", () => {
    const repository = createMockAutomationHubRepository();
    const service = createEmailIntelligenceService(repository);
    const hubspotBefore = repository.getHubSpotSyncLogs().length;

    service.mapEmailToLeadInbox("email-gmail-high-risk-001");

    expect(featureFlags.enableRealEmailSend).toBe(false);
    expect(repository.getHubSpotSyncLogs().length).toBe(hubspotBefore);
    expect(repository.getActivityTimelineItems({ action: "mail_send_attempt_blocked" }).length).toBe(0);
  });

  it("high-risk email is flagged for human approval", () => {
    const repository = createMockAutomationHubRepository();
    const service = createEmailIntelligenceService(repository);

    const result = service.mapEmailToLeadInbox("email-gmail-high-risk-001");

    expect(result.entity?.human_approval_required).toBe(true);
    expect(repository.getActivityTimelineItems({ action: "high_risk_email_flagged" }).length).toBeGreaterThan(0);
  });
});
