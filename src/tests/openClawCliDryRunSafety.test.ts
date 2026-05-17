import { describe, expect, it } from "vitest";
import { renderOpenClawPreviewPage } from "../pages/openClawPreviewPage";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawContractService } from "../services/openClawContractService";
import { createAutomationHubStore } from "../store/automationHubStore";
import type { OpenClawTaskPayload } from "../types/openClawContract";
import { buildDryRunWrapperResult } from "../../scripts/openclaw-dry-run-wrapper";

function unsafePayload(mutator: (payload: OpenClawTaskPayload) => void): OpenClawTaskPayload {
  const payload = createOpenClawContractService(createMockAutomationHubRepository()).buildOpenClawTaskPayload("task-email-analysis-001");
  const cloned = JSON.parse(JSON.stringify(payload)) as OpenClawTaskPayload;
  mutator(cloned);
  return cloned;
}

describe("OpenClaw CLI dry-run safety", () => {
  it("blocks payload when allow_hubspot_update is true", () => {
    const result = buildDryRunWrapperResult(unsafePayload((payload) => (payload.safety.allow_hubspot_update = true as false)));

    expect(result.blocked).toBe(true);
    expect(result.reason).toContain("allow_hubspot_update");
  });

  it("blocks payload when allow_external_command is true", () => {
    const result = buildDryRunWrapperResult(unsafePayload((payload) => (payload.safety.allow_external_command = true as false)));

    expect(result.blocked).toBe(true);
    expect(result.reason).toContain("allow_external_command");
  });

  it("preview page can show dry-run file paths and result", async () => {
    const store = createAutomationHubStore(undefined, "dry_run");
    await store.runOpenClawCliDryRunWrapper("task-email-analysis-001");
    const html = renderOpenClawPreviewPage(store);

    expect(html).toContain("CLI Dry-run Adapter");
    expect(html).toContain(".openclaw-dry-run");
    expect(html).toContain("CLI Dry-run Adapter Result");
    expect(html).toContain("dry_run");
  });
});
