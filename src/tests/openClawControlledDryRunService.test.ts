import { describe, expect, it } from "vitest";
import { createOpenClawAdapter } from "../adapters/factory";
import type { OpenClawAdapter, OpenClawCliDryRunResult } from "../adapters/types";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawArtifactRegistryService } from "../services/openClawArtifactRegistryService";
import { createOpenClawControlledDryRunService } from "../services/openClawControlledDryRunService";
import type { OpenClawTaskPayload } from "../types/openClawContract";

describe("OpenClaw controlled dry-run service", () => {
  it("runs successful controlled dry-run and persists result_json", async () => {
    const repository = createMockAutomationHubRepository();
    const artifactRegistry = createOpenClawArtifactRegistryService(repository);
    const service = createOpenClawControlledDryRunService({ repository, artifactRegistry });

    const result = await service.runControlledDryRun("task-email-analysis-001", "profile-nova-local");
    const task = repository.getAutomationTasks().find((item) => item.id === "task-email-analysis-001");

    expect(result.status).toBe("success");
    expect(result.entity?.status).toBe("dry_run");
    expect(task?.task_status).toBe("completed");
    expect(task?.result_json?.status).toBe("dry_run");
    expect(task?.result_json?.result_json).toMatchObject({ controlled_dry_run: true, profile_id: "profile-nova-local" });
  });

  it("failed dry-run marks task failed", async () => {
    const repository = createMockAutomationHubRepository();
    const base = createOpenClawAdapter("dry_run");
    const failingAdapter: OpenClawAdapter = {
      ...base,
      runCliDryRunWrapper: async (payload: OpenClawTaskPayload): Promise<OpenClawCliDryRunResult> => ({
        status: "failed",
        ok: false,
        blocked: false,
        mock: true,
        input_file_path: "/Users/jason/Nova/Automation Hub/.openclaw-dry-run/fail.input.json",
        output_file_path: "/Users/jason/Nova/Automation Hub/.openclaw-dry-run/fail.result.json",
        adapter_mode: "dry_run",
        safety_check_passed: false,
        errorMessage: `wrapper failed for ${payload.task_id}`
      })
    };
    const service = createOpenClawControlledDryRunService({ repository, openClawAdapter: failingAdapter });

    const result = await service.runControlledDryRun("task-email-analysis-001", "profile-nova-local");
    const task = repository.getAutomationTasks().find((item) => item.id === "task-email-analysis-001");

    expect(result.status).toBe("failed");
    expect(task?.task_status).toBe("failed");
    expect(task?.error_message).toContain("wrapper failed");
  });
});
