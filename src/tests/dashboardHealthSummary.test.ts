import { describe, expect, it } from "vitest";
import { renderDashboardPage } from "../pages/dashboardPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("dashboard health summary", () => {
  it("renders environment mode and current safe state", () => {
    const html = renderDashboardPage(createAutomationHubStore());

    expect(html).toContain("系统健康摘要");
    expect(html).toContain("Environment Mode");
    expect(html).toContain("mock");
    expect(html).toContain("当前环境安全");
  });

  it("renders real email, HubSpot, OpenClaw, and database as disabled", () => {
    const html = renderDashboardPage(createAutomationHubStore());

    expect(html).toContain("真实邮件发送");
    expect(html).toContain("真实 HubSpot sync");
    expect(html).toContain("真实 OpenClaw 执行");
    expect(html).toContain("数据库持久化");
    expect(html).toContain("disabled");
  });
});
