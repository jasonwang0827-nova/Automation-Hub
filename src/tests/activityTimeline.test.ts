import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";

describe("activity timeline mutations", () => {
  it("writes activity timeline entries for key mutations", () => {
    const repository = createMockAutomationHubRepository();
    const initialCount = repository.getActivityTimeline().length;

    repository.approveLead("lead-manual-001");
    repository.editDraft("draft-gmail-001", "Updated mock body");
    repository.markTaskFailed("task-nina-001", "Mock failure");
    const syncLog = repository.queueHubSpotSync("lead-openclaw-nova-001").entity!;
    repository.markHubSpotSyncMockBlocked(syncLog.id);

    const timeline = repository.getActivityTimeline();
    expect(timeline.length).toBeGreaterThanOrEqual(initialCount + 5);
    expect(timeline.some((item) => item.event_type === "lead_approved")).toBe(true);
    expect(timeline.some((item) => item.event_type === "draft_edited")).toBe(true);
    expect(timeline.some((item) => item.event_type === "task_failed")).toBe(true);
    expect(timeline.some((item) => item.event_type === "hubspot_sync_mock_blocked")).toBe(true);
  });

  it("writes activity timeline entry when a transition is blocked", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.markTaskCompleted("task-nina-001", { ok: true });
    expect(result.status).toBe("blocked");
    expect(result.timelineItem).toBeTruthy();

    const blocked = repository.getActivityTimeline().find((item) => item.event_type === "transition_blocked");
    expect(blocked).toBeTruthy();
    expect(blocked?.result).toBe("blocked");
    expect(blocked?.reason).toBeTruthy();
    expect(blocked?.blockedBy).toBe("lifecycle");
  });
});
