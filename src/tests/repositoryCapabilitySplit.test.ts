import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type {
  AutomationHubAuditRepository,
  AutomationHubMutationRepository,
  AutomationHubReadRepository,
  AutomationHubRepository
} from "../repositories/types";

describe("repository capability split", () => {
  it("mockAutomationHubRepository implements the composed AutomationHubRepository contract", () => {
    const repository: AutomationHubRepository = createMockAutomationHubRepository();
    expect(repository.getLeads().length).toBeGreaterThan(0);
    expect(repository.getActivityTimelineSummary().total).toBe(repository.getActivityTimelineItems().length);
    expect(repository.getMockBoundaryStatus().external_apis_disabled).toBe(true);
  });

  it("read repository capability can read leads, tasks, and routing policies", () => {
    const repository: AutomationHubReadRepository = createMockAutomationHubRepository();
    expect(repository.getLeads().length).toBeGreaterThan(0);
    expect(repository.getAutomationTasks().length).toBeGreaterThan(0);
    expect(repository.getAgentRoutingPolicies().length).toBeGreaterThan(0);
    expect(repository.getLeadInboxItems().length).toBe(repository.getLeadInbox().length);
  });

  it("mutation repository capability returns MutationResult", () => {
    const repository: AutomationHubMutationRepository & AutomationHubReadRepository = createMockAutomationHubRepository();
    const draft = repository.getAIReplyDrafts().find((item) => item.draft_status === "pending_review");
    expect(draft).toBeDefined();

    const result = repository.rejectDraft(draft!.id, "Mock rejection for contract test");
    expect(result.status).toBe("success");
    expect(result.allowed).toBe(true);
    expect(result.entity?.draft_status).toBe("rejected");
  });

  it("audit repository capability returns timeline summary", () => {
    const repository: AutomationHubAuditRepository = createMockAutomationHubRepository();
    const summary = repository.getActivityTimelineSummary();
    expect(summary.total).toBe(repository.getActivityTimelineItems().length);
    expect(summary.by_entity_type).toBeTypeOf("object");
  });

  it("mutation still passes workflow guard and blocked mutation writes timeline", () => {
    const repository = createMockAutomationHubRepository();
    const lead = repository.getLeads().find((item) => item.lead_status === "raw");
    expect(lead).toBeDefined();

    const before = repository.getActivityTimelineItems({ result: "blocked" }).length;
    const result = repository.moveLeadToHubSpotSyncQueue(lead!.id);
    const after = repository.getActivityTimelineItems({ result: "blocked" }).length;

    expect(result.status).toBe("blocked");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBeTruthy();
    expect(after).toBeGreaterThan(before);
  });
});
