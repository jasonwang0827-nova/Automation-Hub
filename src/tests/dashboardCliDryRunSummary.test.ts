import { describe, expect, it } from "vitest";
import { renderDashboardPage } from "../pages/dashboardPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("Dashboard CLI dry-run summary", () => {
  it("shows latest dry-run status and safety check", async () => {
    const store = createAutomationHubStore(undefined, "dry_run");
    await store.runOpenClawCliDryRunWrapper("task-email-analysis-001");

    const html = renderDashboardPage(store);

    expect(html).toContain("OpenClaw CLI dry-run");
    expect(html).toContain("最近 dry-run 状态");
    expect(html).toContain("最近 safety check");
    expect(html).toContain("dry_run");
    expect(html).toContain("通过");
  });
});
