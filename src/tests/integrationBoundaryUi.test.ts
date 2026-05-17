import { describe, expect, it } from "vitest";
import { renderSettingsRulesPage } from "../pages/settingsRulesPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("integration boundary UI", () => {
  it("renders the current environment mode", () => {
    const html = renderSettingsRulesPage(createAutomationHubStore());

    expect(html).toContain("当前模式");
    expect(html).toContain("Mock");
    expect(html).toContain("Dry-run");
  });

  it("renders real Gmail, HubSpot, OpenClaw, and database boundaries as disabled", () => {
    const html = renderSettingsRulesPage(createAutomationHubStore());

    expect(html).toContain("真实邮件读取");
    expect(html).toContain("真实邮件发送");
    expect(html).toContain("真实 HubSpot 同步");
    expect(html).toContain("真实 OpenClaw 执行");
    expect(html).toContain("数据库持久化");
    expect(html).toContain("已禁用");
    expect(html).toContain("mockEmailAdapter");
    expect(html).toContain("mockHubSpotAdapter");
    expect(html).toContain("mockOpenClawAdapter");
  });
});
