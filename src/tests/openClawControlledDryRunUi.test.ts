import { describe, expect, it } from "vitest";
import { renderAutomationTasksPage } from "../pages/automationTasksPage";
import { renderDashboardPage } from "../pages/dashboardPage";
import { renderOpenClawPreviewPage } from "../pages/openClawPreviewPage";
import { renderSystemHealthPage } from "../pages/systemHealthPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("OpenClaw controlled dry-run UI", () => {
  it("OpenClaw Preview shows controlled dry-run action and status fields", () => {
    const store = createAutomationHubStore();
    const html = renderOpenClawPreviewPage(store);

    expect(html).toContain("运行 Controlled Dry-run");
    expect(html).toContain("Controlled preflight / result");
    expect(html).toContain("Controlled blocked reason");
  });

  it("Automation Tasks page shows controlled dry-run action", () => {
    const html = renderAutomationTasksPage(createAutomationHubStore());

    expect(html).toContain("Controlled dry-run");
  });

  it("System Health and Dashboard show controlled dry-run summaries", () => {
    const store = createAutomationHubStore();

    expect(renderSystemHealthPage(store)).toContain("最近 controlled dry-run");
    expect(renderDashboardPage(store)).toContain("最近 controlled dry-run task");
  });
});
