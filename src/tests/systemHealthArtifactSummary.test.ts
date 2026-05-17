import { describe, expect, it } from "vitest";
import { renderSystemHealthPage } from "../pages/systemHealthPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("System Health artifact summary", () => {
  it("renders artifact summary", async () => {
    const store = createAutomationHubStore(undefined, "dry_run");
    await store.runOpenClawCliDryRunWrapper("task-email-analysis-001");
    const html = renderSystemHealthPage(store);

    expect(html).toContain("OpenClaw Dry-run Artifacts");
    expect(html).toContain("保留最近 20 条");
    expect(html).toContain("task-email-analysis-001");
  });
});
