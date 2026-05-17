import { describe, expect, it } from "vitest";
import { createOpenClawArtifactRegistryService } from "../services/openClawArtifactRegistryService";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("OpenClaw artifact cleanup", () => {
  it("returns MutationResult and writes Activity Timeline", async () => {
    const store = createAutomationHubStore(undefined, "dry_run");
    await store.runOpenClawCliDryRunWrapper("task-email-analysis-001");

    const result = await store.cleanupOldDryRunArtifacts({ max_items: 20 });

    expect(result.allowed).toBe(true);
    expect(result.entity?.retained_count).toBeGreaterThan(0);
    expect(store.getActivityTimelineItems({ action: "openclaw_dry_run_artifact_cleanup_completed" }).length).toBeGreaterThan(0);
  });

  it("blocks cleanup outside .openclaw-dry-run", async () => {
    const repository = createMockAutomationHubRepository();
    const registry = createOpenClawArtifactRegistryService(repository);
    registry.registerDryRunArtifact({
      task_id: "task-email-analysis-001",
      agent_name: "nova",
      task_type: "email_analysis",
      status: "dry_run",
      input_file_path: "/Users/jason/Nova/Automation Hub/src/main.ts",
      output_file_path: "/Users/jason/Nova/Automation Hub/.openclaw-dry-run/x.result.json",
      safety_check_passed: true,
      blocked_reason: null,
      error_message: null,
      adapter_mode: "dry_run",
      dry_run: true,
      real_execution_enabled: false,
      metadata_json: {}
    });

    const result = await registry.cleanupOldDryRunArtifacts({ max_items: 0 });

    expect(result.status).toBe("blocked");
    expect(result.entity?.blocked_paths[0]).toContain("src/main.ts");
  });
});
