import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";

describe("MutationResult", () => {
  it("returns success and allowed=true for successful mutations", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.approveLead("lead-manual-001");

    expect(result.status).toBe("success");
    expect(result.allowed).toBe(true);
    expect(result.entity?.lead_status).toBe("qualified_lead");
    expect(result.timelineItem?.event_type).toBe("lead_approved");
  });

  it("returns blocked and reason for guarded mutations", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.markTaskCompleted("task-nina-001", { ok: true });

    expect(result.status).toBe("blocked");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBeTruthy();
    expect(result.blockedBy).toBe("lifecycle");
  });

  it("returns failed and errorMessage for runtime errors", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.approveLead("missing-lead");

    expect(result.status).toBe("failed");
    expect(result.allowed).toBe(false);
    expect(result.errorMessage).toContain("Lead not found");
  });

  it("returns high-risk blocked metadata when approving a high-risk draft", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.approveDraft("draft-gmail-001");

    expect(result.status).toBe("blocked");
    expect(result.allowed).toBe(false);
    expect(result.requiresHumanApproval).toBe(true);
    expect(result.riskLevel).toBe("high");
    expect(result.reason).toBeTruthy();
  });

  it("blocks real HubSpot sync attempts in the current mock phase", () => {
    const repository = createMockAutomationHubRepository();
    const syncLog = repository.queueHubSpotSync("lead-openclaw-nova-001").entity!;
    const ready = repository.markHubSpotSyncReady(syncLog.id);
    const result = repository.attemptHubSpotRealSync(ready.entity!.id);

    expect(result.status).toBe("blocked");
    expect(result.allowed).toBe(false);
    expect(result.blockedBy).toBe("mock_boundary");
    expect(result.reason).toContain("当前阶段不允许真实同步 HubSpot");
  });

  it("service layer preserves blocked reasons from the repository", () => {
    const repository = createMockAutomationHubRepository();
    const service = createEmailIntelligenceService(repository);
    const result = service.approveReplyDraft("draft-gmail-001");

    expect(result.status).toBe("blocked");
    expect(result.reason).toBeTruthy();
    expect(result.requiresHumanApproval).toBe(true);
  });

  it("blocked mutations return timelineItem for direct UI feedback", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.markTaskCompleted("task-nina-001", { ok: true });

    expect(result.status).toBe("blocked");
    expect(result.timelineItem?.event_type).toBe("transition_blocked");
    expect(result.timelineItem?.result).toBe("blocked");
  });
});
