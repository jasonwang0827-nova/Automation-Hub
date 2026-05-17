import { describe, expect, it } from "vitest";
import { renderSystemHealthPage } from "../pages/systemHealthPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("system health page", () => {
  it("renders system health sections and default mock mode", () => {
    const html = renderSystemHealthPage(createAutomationHubStore());

    expect(html).toContain("系统健康");
    expect(html).toContain("Environment Mode");
    expect(html).toContain("mock");
    expect(html).toContain("Feature Flags");
    expect(html).toContain("Mock Boundary");
  });

  it("renders Gmail, HubSpot, OpenClaw, and Database as disabled or mock-boundary integrations", () => {
    const html = renderSystemHealthPage(createAutomationHubStore());

    expect(html).toContain("Gmail");
    expect(html).toContain("HubSpot");
    expect(html).toContain("OpenClaw");
    expect(html).toContain("Database");
    expect(html).toContain("写入禁用");
    expect(html).toContain("真实操作全部禁用");
  });

  it("renders audit action buttons", () => {
    const html = renderSystemHealthPage(createAutomationHubStore());

    expect(html).toContain("运行系统健康检查");
    expect(html).toContain("写入 Activity Timeline");
    expect(html).toContain("查看 disabled real operations");
  });
});
