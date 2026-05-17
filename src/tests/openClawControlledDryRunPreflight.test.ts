import { describe, expect, it } from "vitest";
import { featureFlags } from "../config/featureFlags";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawControlledDryRunService } from "../services/openClawControlledDryRunService";

describe("OpenClaw controlled dry-run preflight", () => {
  it("must pass preflight before controlled dry-run", () => {
    const service = createOpenClawControlledDryRunService({ repository: createMockAutomationHubRepository() });
    const result = service.validateControlledDryRunPreflight("task-email-analysis-001", "profile-nova-local");

    expect(result.status).toBe("success");
    expect(result.allowed).toBe(true);
    expect(result.entity?.metadata.controlled_dry_run).toBe(true);
  });

  it("blocks missing profile", () => {
    const service = createOpenClawControlledDryRunService({ repository: createMockAutomationHubRepository() });
    const result = service.validateControlledDryRunPreflight("task-email-analysis-001", "missing-profile");

    expect(result.status).toBe("blocked");
    expect(result.reason).toContain("profile");
  });

  it("blocks dangerous real execution profile", () => {
    const repository = createMockAutomationHubRepository();
    const profile = repository.getOpenClawEnvironmentProfile("profile-nova-local") as unknown as { real_execution_enabled: boolean };
    profile.real_execution_enabled = true;
    const service = createOpenClawControlledDryRunService({ repository });
    const result = service.validateControlledDryRunPreflight("task-email-analysis-001", "profile-nova-local");

    expect(result.status).toBe("blocked");
    expect(result.reason).toContain("real execution");
  });

  it("keeps enableRealOpenClawExecution disabled", () => {
    expect(featureFlags.enableRealOpenClawExecution).toBe(false);
  });
});
