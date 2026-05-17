import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type { AutomationHubQueryRepository } from "../repositories/types";

describe("repository query capabilities", () => {
  it("returns pending review drafts", () => {
    const repository: AutomationHubQueryRepository = createMockAutomationHubRepository();
    const drafts = repository.getPendingReviewDrafts();

    expect(drafts.length).toBeGreaterThan(0);
    expect(drafts.every((draft) => draft.draft_status === "pending_review")).toBe(true);
  });

  it("returns high-risk items from mock operational data", () => {
    const repository = createMockAutomationHubRepository();
    const highRiskItems = repository.getHighRiskItems();

    expect(highRiskItems.length).toBeGreaterThan(0);
    expect(highRiskItems.some((item) => item.risk_level === "high" || item.human_approval_required)).toBe(true);
  });

  it("returns pending HubSpot sync items without real sync success", () => {
    const repository = createMockAutomationHubRepository();
    const pendingSyncs = repository.getPendingHubSpotSyncItems();

    expect(pendingSyncs.length).toBeGreaterThan(0);
    expect(pendingSyncs.every((item) => ["queued", "pending", "needs_approval", "ready"].includes(item.sync_status))).toBe(true);
  });

  it("returns open follow-up tasks and qualified leads", () => {
    const repository = createMockAutomationHubRepository();

    expect(repository.getOpenFollowUpTasks().every((task) => task.task_status !== "completed")).toBe(true);
    expect(repository.getQualifiedLeads().every((lead) => ["qualified", "qualified_lead"].includes(lead.lead_status))).toBe(true);
  });
});
