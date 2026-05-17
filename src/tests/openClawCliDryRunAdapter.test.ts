import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { createOpenClawAdapter } from "../adapters/factory";
import { DEFAULT_ENVIRONMENT_MODE } from "../config/environment";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawContractService } from "../services/openClawContractService";

describe("OpenClaw CLI dry-run adapter", () => {
  it("writes payload to local JSON file", async () => {
    const adapter = createOpenClawAdapter("dry_run");
    const service = createOpenClawContractService(createMockAutomationHubRepository(), "dry_run", adapter);
    const payload = service.buildOpenClawTaskPayload("task-email-analysis-001");

    const result = await adapter.writeTaskPayloadFile(payload);

    expect(result.status).toBe("dry_run");
    expect(result.data?.input_file_path).toContain(".openclaw-dry-run");
    const savedPayload = JSON.parse(await readFile(result.data?.input_file_path ?? "", "utf8")) as { task_id: string };
    expect(savedPayload.task_id).toBe("task-email-analysis-001");
  });

  it("does not execute real OpenClaw command", () => {
    const adapter = createOpenClawAdapter("dry_run");

    expect(adapter.executeExternalCommand().blocked).toBe(true);
    expect(adapter.executeExternalCommand().reason).toContain("never executes real external commands");
  });

  it("factory returns CLI dry-run adapter in dry_run mode", () => {
    const adapter = createOpenClawAdapter("dry_run");

    expect(adapter.adapterName).toBe("openClawCliDryRunAdapter");
    expect(adapter.getOpenClawAdapterMode()).toBe("dry_run");
  });

  it("keeps default environment mode as mock", () => {
    expect(DEFAULT_ENVIRONMENT_MODE).toBe("mock");
  });
});
