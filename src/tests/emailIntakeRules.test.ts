import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";
import type { EmailMessage } from "../types/domain";

function message(overrides: Partial<EmailMessage>): EmailMessage {
  return {
    id: "email-test",
    mail_account_id: "mail-profile-cyberskin-sales-gmail",
    business_unit_id: "bu-cyberskin-b2b",
    client_id: null,
    thread_id: "thread-test",
    provider_message_id: "provider-test",
    direction: "inbound",
    from_email: "buyer@example.com",
    to_emails: ["jason.wang@cyberskin.com"],
    subject: "Wholesale price list request",
    body_preview: "Please send wholesale quote details.",
    matched_lead_id: null,
    risk_level: "low",
    risk_flags: [],
    human_approval_required: false,
    sync_status: "mock_imported",
    received_at: "2026-05-17T12:00:00-04:00",
    ...overrides
  };
}

describe("email intake rules", () => {
  it("matches price list / wholesale email", () => {
    const service = createEmailIntelligenceService(createMockAutomationHubRepository());
    const result = service.matchEmailIntakeRules(message({}));

    expect(result.matched).toBe(true);
    expect(result.matched_rule_id).toBe("email-rule-wholesale-quote");
    expect(result.target_task_type).toBe("email_analysis");
  });

  it("recognizes PO / reorder as high priority", () => {
    const service = createEmailIntelligenceService(createMockAutomationHubRepository());
    const result = service.matchEmailIntakeRules(message({ subject: "PO reorder", body_preview: "Please process purchase order reorder." }));

    expect(result.matched_rule_id).toBe("email-rule-po-reorder");
    expect(result.priority).toBe("high");
  });

  it("requires human approval for complaint / wrong item email", () => {
    const service = createEmailIntelligenceService(createMockAutomationHubRepository());
    const result = service.matchEmailIntakeRules(
      message({ subject: "Wrong item complaint", body_preview: "Wrong item and missing item complaint requires replacement." })
    );

    expect(result.risk_level).toBe("high");
    expect(result.human_approval_required).toBe(true);
  });
});
