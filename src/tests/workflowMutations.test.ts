import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";

describe("mock workflow mutations", () => {
  it("approveLead changes lead review state to qualified_lead", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.approveLead("lead-manual-001");
    expect(result.status).toBe("success");
    expect(result.allowed).toBe(true);
    const lead = result.entity!;
    expect(lead.lead_status).toBe("qualified_lead");
    expect(repository.getLeadInbox().find((item) => item.lead_id === lead.id)?.inbox_status).toBe("qualified");
  });

  it("disqualifyLead writes disqualified state and reason", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.disqualifyLead("lead-manual-001", "Not a fit");
    expect(result.status).toBe("success");
    const lead = result.entity!;
    expect(lead.lead_status).toBe("disqualified");
    expect(lead.disqualification_reason).toBe("Not a fit");
  });

  it("queueHubSpotSync only enters mock queue and does not mark real synced success", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.queueHubSpotSync("lead-openclaw-nova-001");
    expect(result.status).toBe("success");
    const syncLog = result.entity!;
    expect(syncLog.sync_status).toBe("queued");
    expect(syncLog.synced_at).toBeNull();
    expect(syncLog.response_json).toBeNull();
  });

  it("approveDraft cannot bypass high-risk safety rule", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.approveDraft("draft-gmail-001");
    expect(result.status).toBe("blocked");
    expect(result.allowed).toBe(false);
    expect(result.requiresHumanApproval).toBe(true);
    expect(result.reason).toBeTruthy();
    const draft = result.entity!;
    expect(draft.risk_level).toBe("high");
    expect(draft.draft_status).toBe("pending_review");
  });
});
