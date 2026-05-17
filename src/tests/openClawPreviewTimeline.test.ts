import { describe, expect, it } from "vitest";
import { createOpenClawAdapter } from "../adapters/factory";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawContractService } from "../services/openClawContractService";

describe("OpenClaw preview timeline", () => {
  it("generating preview writes Activity Timeline", () => {
    const repository = createMockAutomationHubRepository();
    const service = createOpenClawContractService(repository, "mock", createOpenClawAdapter("mock"));

    const result = service.auditOpenClawTaskPreview("task-email-analysis-001");
    const timelineItems = repository.getActivityTimelineItems({ entity_type: "automation_task" });

    expect(result.status).toBe("success");
    expect(result.timelineItem?.action).toBe("openclaw_task_preview");
    expect(timelineItems.some((item) => item.action === "openclaw_task_preview" && item.task_id === "task-email-analysis-001")).toBe(
      true
    );
    expect(result.timelineItem?.metadata_json?.real_execution_enabled).toBe(false);
  });

  it("generating dry-run result writes Activity Timeline", () => {
    const repository = createMockAutomationHubRepository();
    const service = createOpenClawContractService(repository, "mock", createOpenClawAdapter("mock"));

    const result = service.auditOpenClawDryRunPreview("task-lead-enrichment-001");

    expect(result.status).toBe("success");
    expect(result.entity?.status).toBe("dry_run");
    expect(result.timelineItem?.action).toBe("openclaw_dry_run_preview");
    expect(result.timelineItem?.metadata_json?.dry_run).toBe(true);
    expect(result.timelineItem?.metadata_json?.hubspot_write_enabled).toBe(false);
  });
});
