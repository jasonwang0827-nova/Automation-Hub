import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";

describe("state transitions", () => {
  it("does not allow any pending_review draft to become sent", () => {
    const repository = createMockAutomationHubRepository();
    const draft = repository.editDraft("draft-gmail-001", "Updated mock body").entity!;
    expect(draft.draft_status).toBe("pending_review");
    expect(repository.getAIReplyDrafts().map((item) => item.draft_status)).not.toContain("sent");
  });

  it("supports task assigned -> running -> completed", () => {
    const repository = createMockAutomationHubRepository();
    const assigned = repository.assignTaskToAgent("task-nina-001", "agent-nina").entity!;
    expect(assigned.task_status).toBe("assigned");

    const running = repository.markTaskRunning("task-nina-001").entity!;
    expect(running.task_status).toBe("running");
    expect(running.started_at).toBeTruthy();

    const completed = repository.markTaskCompleted("task-nina-001", { ok: true }).entity!;
    expect(completed.task_status).toBe("completed");
    expect(completed.result_json).toEqual({ ok: true });
  });

  it("supports failed task transition and records errorMessage", () => {
    const repository = createMockAutomationHubRepository();
    const failed = repository.markTaskFailed("task-nina-001", "Mock failure").entity!;
    expect(failed.task_status).toBe("failed");
    expect(failed.error_message).toBe("Mock failure");
  });

  it("marks HubSpot sync ready then mock_blocked with blocked reason", () => {
    const repository = createMockAutomationHubRepository();
    const syncLog = repository.queueHubSpotSync("lead-openclaw-nova-001").entity!;
    expect(repository.markHubSpotSyncReady(syncLog.id).entity!.sync_status).toBe("ready");

    const blocked = repository.markHubSpotSyncMockBlocked(syncLog.id).entity!;
    expect(blocked.sync_status).toBe("mock_blocked");
    expect(blocked.blocked_reason).toContain("real HubSpot writes are disabled");
  });
});
