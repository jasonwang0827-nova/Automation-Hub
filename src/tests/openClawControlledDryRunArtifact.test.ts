import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawArtifactRegistryService } from "../services/openClawArtifactRegistryService";
import { createOpenClawControlledDryRunService } from "../services/openClawControlledDryRunService";

describe("OpenClaw controlled dry-run artifact integration", () => {
  it("successful dry-run registers artifact and dry-run audit with profile_id", async () => {
    const repository = createMockAutomationHubRepository();
    const artifactRegistry = createOpenClawArtifactRegistryService(repository);
    const service = createOpenClawControlledDryRunService({ repository, artifactRegistry });

    await service.runControlledDryRun("task-email-analysis-001", "profile-nova-local");
    const artifact = artifactRegistry.getDryRunArtifactByTaskId("task-email-analysis-001");
    const audit = repository.getOpenClawDryRunAuditRecords()[0];

    expect(artifact?.profile_id).toBe("profile-nova-local");
    expect(artifact?.input_file_path).toContain(".openclaw-dry-run");
    expect(audit.profile_id).toBe("profile-nova-local");
  });

  it("blocked dry-run writes Activity Timeline", () => {
    const repository = createMockAutomationHubRepository();
    const service = createOpenClawControlledDryRunService({ repository });

    const result = service.validateControlledDryRunPreflight("task-draft-review-001", "profile-nova-local");
    const blocked = repository.getActivityTimelineItems({ action: "openclaw_controlled_dry_run_preflight_blocked" });

    expect(result.status).toBe("blocked");
    expect(blocked.length).toBeGreaterThan(0);
  });
});
