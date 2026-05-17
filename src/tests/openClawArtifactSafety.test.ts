import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawArtifactRegistryService } from "../services/openClawArtifactRegistryService";

describe("OpenClaw artifact cleanup safety", () => {
  it("only allows .input.json and .result.json files", async () => {
    const registry = createOpenClawArtifactRegistryService(createMockAutomationHubRepository());
    registry.registerDryRunArtifact({
      task_id: "task-email-analysis-001",
      agent_name: "nova",
      task_type: "email_analysis",
      status: "dry_run",
      input_file_path: "/Users/jason/Nova/Automation Hub/.openclaw-dry-run/unsafe.txt",
      output_file_path: "/Users/jason/Nova/Automation Hub/.openclaw-dry-run/safe.result.json",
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
    expect(result.entity?.reason).toContain("unsupported file extension");
  });
});
