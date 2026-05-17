import { describe, expect, it } from "vitest";
import { renderDashboardPage } from "../pages/dashboardPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("Dashboard OpenClaw profiles", () => {
  it("shows active profile count and profile statuses", () => {
    const store = createAutomationHubStore();
    const html = renderDashboardPage(store);

    expect(html).toContain("Active OpenClaw profiles");
    expect(html).toContain("Nova profile status");
    expect(html).toContain("Nina profile status");
    expect(html).toContain("最近 profile detection");
    expect(html).toContain("最近 profile dry-run");
  });
});
