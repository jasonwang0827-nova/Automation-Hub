import { describe, expect, it } from "vitest";
import type { OpenClawContractService } from "../services/openClawContractService";
import { createOpenClawContractService } from "../services/openClawContractService";
import { createOpenClawControlledDryRunService } from "../services/openClawControlledDryRunService";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type { OpenClawTaskPayload } from "../types/openClawContract";

function unsafeContract(mutator: (payload: OpenClawTaskPayload) => void): OpenClawContractService {
  const repository = createMockAutomationHubRepository();
  const base = createOpenClawContractService(repository, "dry_run");
  return {
    ...base,
    buildOpenClawTaskPayload: (taskId: string) => {
      const payload = base.buildOpenClawTaskPayload(taskId);
      mutator(payload);
      return payload;
    }
  };
}

describe("OpenClaw controlled dry-run safety", () => {
  it("blocks allow_send_email=true", () => {
    const repository = createMockAutomationHubRepository();
    const service = createOpenClawControlledDryRunService({
      repository,
      contractService: unsafeContract((payload) => {
        (payload.safety as unknown as { allow_send_email: boolean }).allow_send_email = true;
      })
    });

    expect(service.validateControlledDryRunPreflight("task-email-analysis-001", "profile-nova-local").status).toBe("blocked");
  });

  it("blocks allow_hubspot_update=true", () => {
    const service = createOpenClawControlledDryRunService({
      repository: createMockAutomationHubRepository(),
      contractService: unsafeContract((payload) => {
        (payload.safety as unknown as { allow_hubspot_update: boolean }).allow_hubspot_update = true;
      })
    });

    expect(service.validateControlledDryRunPreflight("task-email-analysis-001", "profile-nova-local").status).toBe("blocked");
  });

  it("blocks allow_external_command=true", () => {
    const service = createOpenClawControlledDryRunService({
      repository: createMockAutomationHubRepository(),
      contractService: unsafeContract((payload) => {
        (payload.safety as unknown as { allow_external_command: boolean }).allow_external_command = true;
      })
    });

    expect(service.validateControlledDryRunPreflight("task-email-analysis-001", "profile-nova-local").status).toBe("blocked");
  });

  it("blocks high-risk and human approval required tasks", () => {
    const service = createOpenClawControlledDryRunService({ repository: createMockAutomationHubRepository() });
    const result = service.validateControlledDryRunPreflight("task-draft-review-001", "profile-nova-local");

    expect(result.status).toBe("blocked");
    expect(result.reason).toContain("High-risk");
  });
});
