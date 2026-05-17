import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawContractService } from "../services/openClawContractService";

describe("OpenClaw task preview service", () => {
  it("generates payload JSON and validation result", () => {
    const repository = createMockAutomationHubRepository();
    repository.assignTaskToAgent("task-email-analysis-001", "agent-nova");
    const service = createOpenClawContractService(repository);
    const preview = service.getOpenClawTaskPreview("task-email-analysis-001");

    expect(preview.payload.task_id).toBe("task-email-analysis-001");
    expect(preview.payload.agent_name).toBe("nova");
    expect(preview.payloadValidation).toBe(true);
  });

  it("generates dry-run result JSON", () => {
    const repository = createMockAutomationHubRepository();
    repository.assignTaskToAgent("task-email-analysis-001", "agent-nova");
    const service = createOpenClawContractService(repository);
    const dryRun = service.getOpenClawDryRunPreview("task-email-analysis-001");

    expect(dryRun.status).toBe("dry_run");
    expect(dryRun.task_id).toBe("task-email-analysis-001");
  });

  it("high-risk task preview requires human approval", () => {
    const service = createOpenClawContractService(createMockAutomationHubRepository());
    const preview = service.getOpenClawTaskPreview("task-draft-review-001");

    expect(preview.safetySummary.high_risk).toBe(true);
    expect(preview.safetySummary.human_approval_required).toBe(true);
    expect(preview.safetySummary.auto_execute_allowed).toBe(false);
  });

  it("generating preview writes Activity Timeline", () => {
    const repository = createMockAutomationHubRepository();
    repository.assignTaskToAgent("task-email-analysis-001", "agent-nova");
    const service = createOpenClawContractService(repository);
    const before = repository.getActivityTimelineItems({ entity_type: "automation_task" }).length;
    const result = service.auditOpenClawTaskPreview("task-email-analysis-001");
    const after = repository.getActivityTimelineItems({ entity_type: "automation_task" }).length;

    expect(result.status).toBe("success");
    expect(after).toBeGreaterThan(before);
    expect(result.timelineItem?.action).toBe("openclaw_task_preview");
  });
});
