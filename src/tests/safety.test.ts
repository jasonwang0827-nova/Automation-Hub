import { describe, expect, it } from "vitest";
import { mockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { sensitiveRiskTerms } from "../utils/sensitiveRiskTerms";

describe("safety rules", () => {
  it("keeps every AI reply draft in pending_review by default", () => {
    expect(mockAutomationHubRepository.getAIReplyDrafts().length).toBeGreaterThan(0);
    expect(mockAutomationHubRepository.getAIReplyDrafts().every((draft) => draft.draft_status === "pending_review")).toBe(true);
  });

  it("requires human approval for every high-risk email", () => {
    const highRiskEmails = mockAutomationHubRepository.getEmailMessages().filter((message) => message.risk_level === "high");
    expect(highRiskEmails.length).toBeGreaterThan(0);
    expect(highRiskEmails.every((message) => message.human_approval_required)).toBe(true);
  });

  it("approval-gates all sensitive commercial and legal-risk terms", () => {
    const messages = mockAutomationHubRepository.getEmailMessages();
    const rules = mockAutomationHubRepository.getEmailMonitorRules();

    for (const term of sensitiveRiskTerms) {
      const coveredByMessage = messages.some((message) => message.risk_flags.includes(term) && message.human_approval_required);
      const coveredByRule = rules.some((rule) => rule.match_terms.includes(term) && rule.human_approval_required);
      expect(coveredByMessage || coveredByRule).toBe(true);
    }
  });
});
