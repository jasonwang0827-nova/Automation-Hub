import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawContractService } from "../services/openClawContractService";
import type { OpenClawTaskPayload } from "../types/openClawContract";
import { buildDryRunWrapperResult, runOpenClawDryRunWrapper } from "../../scripts/openclaw-dry-run-wrapper";

function clonePayload(payload: OpenClawTaskPayload): OpenClawTaskPayload {
  return JSON.parse(JSON.stringify(payload)) as OpenClawTaskPayload;
}

describe("OpenClaw dry-run wrapper", () => {
  it("reads payload JSON and returns dry_run", async () => {
    const service = createOpenClawContractService(createMockAutomationHubRepository());
    const payload = service.buildOpenClawTaskPayload("task-email-analysis-001");
    const dir = await mkdtemp(join(tmpdir(), "openclaw-wrapper-"));
    const input = join(dir, "input.json");
    const output = join(dir, "output.json");

    await writeFile(input, JSON.stringify(payload, null, 2), "utf8");
    const result = await runOpenClawDryRunWrapper(input, output);
    const outputJson = JSON.parse(await readFile(output, "utf8")) as { status: string; task_id: string };

    expect(result.blocked).toBe(false);
    expect(result.result.status).toBe("dry_run");
    expect(outputJson.status).toBe("dry_run");
    expect(outputJson.task_id).toBe("task-email-analysis-001");
  });

  it("blocks payload when allow_send_email is true", () => {
    const payload = createOpenClawContractService(createMockAutomationHubRepository()).buildOpenClawTaskPayload("task-email-analysis-001");
    const unsafe = clonePayload(payload);
    unsafe.safety.allow_send_email = true as false;

    const result = buildDryRunWrapperResult(unsafe);

    expect(result.blocked).toBe(true);
    expect(result.result.status).toBe("blocked");
    expect(result.reason).toContain("allow_send_email");
  });
});
