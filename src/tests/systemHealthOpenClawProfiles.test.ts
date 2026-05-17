import { describe, expect, it } from "vitest";
import { renderSystemHealthPage } from "../pages/systemHealthPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("System Health OpenClaw profiles", () => {
  it("renders OpenClaw environment profile list", () => {
    const store = createAutomationHubStore();
    const html = renderSystemHealthPage(store);

    expect(html).toContain("OpenClaw 环境档案");
    expect(html).toContain("Nova Local");
    expect(html).toContain("Nina Local");
    expect(html).toContain("Automation Hub Local");
    expect(html).toContain("真实 OpenClaw execution 始终 disabled");
  });
});
