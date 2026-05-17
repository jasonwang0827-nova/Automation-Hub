import { describe, expect, it } from "vitest";
import { renderOpenClawPreviewPage } from "../pages/openClawPreviewPage";
import { createAutomationHubStore } from "../store/automationHubStore";
import { featureFlags } from "../config/featureFlags";

describe("OpenClaw Preview artifacts", () => {
  it("shows recent dry-run files", async () => {
    const store = createAutomationHubStore(undefined, "dry_run");
    await store.runOpenClawCliDryRunWrapper("task-email-analysis-001");
    const html = renderOpenClawPreviewPage(store);

    expect(html).toContain("最近 Dry-run 文件");
    expect(html).toContain("task-email-analysis-001");
    expect(html).toContain(".openclaw-dry-run");
    expect(featureFlags.enableRealOpenClawExecution).toBe(false);
  });
});
