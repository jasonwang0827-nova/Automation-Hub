import { describe, expect, it } from "vitest";
import { createOpenClawAdapter } from "../adapters/factory";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawContractService } from "../services/openClawContractService";

describe("OpenClaw dry-run adapter foundation", () => {
  it("executeTaskDryRun returns dry_run status", () => {
    const adapter = createOpenClawAdapter("mock");
    const service = createOpenClawContractService(createMockAutomationHubRepository(), "mock", adapter);
    const payload = service.buildOpenClawTaskPayload("task-email-analysis-001");
    const result = adapter.executeTaskDryRun(payload);

    expect(result.status).toBe("dry_run");
    expect(result.data?.status).toBe("dry_run");
    expect(result.data?.task_id).toBe("task-email-analysis-001");
  });

  it("validateDryRunCapability reports real execution disabled", () => {
    const adapter = createOpenClawAdapter("mock");
    const result = adapter.validateDryRunCapability();

    expect(result.status).toBe("dry_run");
    expect(result.data?.real_execution_enabled).toBe(false);
    expect(result.data?.email_send_enabled).toBe(false);
    expect(result.data?.hubspot_write_enabled).toBe(false);
  });

  it("getDryRunBoundaryStatus shows external command blocked", () => {
    const adapter = createOpenClawAdapter("dry_run");
    const boundary = adapter.getDryRunBoundaryStatus();

    expect(boundary.adapter_mode).toBe("dry_run");
    expect(boundary.dry_run_placeholder).toBe(false);
    expect(boundary.external_command_blocked).toBe(true);
  });

  it("direct HubSpot update and external command remain blocked", () => {
    const adapter = createOpenClawAdapter("mock");

    expect(adapter.directHubSpotUpdate().blocked).toBe(true);
    expect(adapter.executeExternalCommand().blocked).toBe(true);
  });
});
