import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";

describe("email to lead mapping", () => {
  it("inbound email can create Lead Inbox item and mapping log", () => {
    const repository = createMockAutomationHubRepository();
    const service = createEmailIntelligenceService(repository);
    const result = service.mapEmailToLeadInbox("email-gmail-high-risk-001");

    expect(result.status).toBe("success");
    expect(result.entity?.lead_inbox_item_id).toBeTruthy();
    expect(repository.getLeadInbox().some((item) => item.id === result.entity?.lead_inbox_item_id)).toBe(true);
    expect(repository.getEmailIntakeProcessingLogs().length).toBeGreaterThan(0);
  });

  it("mapping writes Activity Timeline", () => {
    const repository = createMockAutomationHubRepository();
    const service = createEmailIntelligenceService(repository);

    service.mapEmailToLeadInbox("email-gmail-high-risk-001");

    expect(repository.getActivityTimelineItems({ action: "email_to_lead_mapping_started" }).length).toBeGreaterThan(0);
    expect(repository.getActivityTimelineItems({ action: "email_to_lead_mapping_completed" }).length).toBeGreaterThan(0);
  });

  it("no rule matched writes no_rule_matched timeline", () => {
    const repository = createMockAutomationHubRepository();
    const message = repository.getEmailMessages()[0];
    message.id = "email-no-rule";
    message.subject = "Plain hello";
    message.body_preview = "Just saying hello with no buying signal.";
    message.risk_flags = [];
    message.risk_level = "low";
    message.human_approval_required = false;
    const service = createEmailIntelligenceService(repository);

    const result = service.mapEmailToLeadInbox("email-no-rule");

    expect(result.entity?.status).toBe("no_rule_matched");
    expect(repository.getActivityTimelineItems({ action: "email_intake_no_rule_matched" }).length).toBeGreaterThan(0);
  });
});
