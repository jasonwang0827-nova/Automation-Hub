import { describe, expect, it } from "vitest";
import { createOpenClawAdapter } from "../adapters/factory";
import { featureFlags } from "../config/featureFlags";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawContractService } from "../services/openClawContractService";

describe("OpenClaw CLI dry-run status", () => {
  it("defaults real_execution_enabled to false", () => {
    const status = createOpenClawAdapter("dry_run").getCliDryRunStatus();

    expect(status.real_execution_enabled).toBe(false);
    expect(status.dry_run_supported).toBe(true);
    expect(featureFlags.enableRealOpenClawExecution).toBe(false);
  });

  it("returns last input/output file path after dry-run", async () => {
    const adapter = createOpenClawAdapter("dry_run");
    const service = createOpenClawContractService(createMockAutomationHubRepository(), "dry_run", adapter);
    const payload = service.buildOpenClawTaskPayload("task-email-analysis-001");

    await adapter.runCliDryRunWrapper(payload);
    const paths = adapter.getLastCliDryRunFilePaths();
    const status = adapter.getCliDryRunStatus();

    expect(paths.input_file_path).toContain(".openclaw-dry-run");
    expect(paths.output_file_path).toContain(".openclaw-dry-run");
    expect(status.last_task_id).toBe("task-email-analysis-001");
  });

  it("exposes safety check passed field", async () => {
    const adapter = createOpenClawAdapter("dry_run");
    const service = createOpenClawContractService(createMockAutomationHubRepository(), "dry_run", adapter);

    await adapter.runCliDryRunWrapper(service.buildOpenClawTaskPayload("task-email-analysis-001"));

    expect(adapter.getLastSafetyCheck()?.passed).toBe(true);
    expect(adapter.getCliDryRunStatus().last_safety_check?.passed).toBe(true);
  });
});
