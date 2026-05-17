import { describe, expect, it } from "vitest";
import { createOpenClawAdapter } from "../adapters/factory";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawArtifactRegistryService } from "../services/openClawArtifactRegistryService";
import { createOpenClawContractService } from "../services/openClawContractService";

describe("OpenClaw profile dry-run audit", () => {
  it("dry-run artifact can be associated with profile_id", () => {
    const repository = createMockAutomationHubRepository();
    const registry = createOpenClawArtifactRegistryService(repository);
    const result = registry.registerDryRunArtifact({
      profile_id: "profile-nova-local",
      task_id: "task-email-analysis-001",
      agent_name: "nova",
      task_type: "email_analysis",
      status: "dry_run",
      input_file_path: "/Users/jason/Nova/Automation Hub/.openclaw-dry-run/task.input.json",
      output_file_path: "/Users/jason/Nova/Automation Hub/.openclaw-dry-run/task.result.json",
      safety_check_passed: true,
      blocked_reason: null,
      error_message: null,
      adapter_mode: "dry_run",
      dry_run: true,
      real_execution_enabled: false,
      metadata_json: {}
    });

    expect(result.status).toBe("success");
    expect(result.entity?.profile_id).toBe("profile-nova-local");
  });

  it("recordOpenClawDryRunAudit writes profile dry-run audit record", () => {
    const repository = createMockAutomationHubRepository();
    const adapter = createOpenClawAdapter("dry_run");
    const service = createOpenClawContractService(repository, "dry_run", adapter);
    const dryRun = service.buildDryRunOpenClawResult("task-email-analysis-001");

    const result = repository.recordOpenClawDryRunAudit("profile-nova-local", dryRun, {
      input_file_path: "/Users/jason/Nova/Automation Hub/.openclaw-dry-run/task.input.json",
      output_file_path: "/Users/jason/Nova/Automation Hub/.openclaw-dry-run/task.result.json"
    });

    expect(result.status).toBe("success");
    expect(repository.getOpenClawDryRunAuditRecords()[0].profile_id).toBe("profile-nova-local");
    expect(result.timelineItem?.action).toBe("openclaw_profile_dry_run_audit_recorded");
  });
});
