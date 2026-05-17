import { describe, expect, it } from "vitest";
import { renderSettingsRulesPage } from "../pages/settingsRulesPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("settings rules page", () => {
  it("renders routing policy fields", () => {
    const store = createAutomationHubStore();
    const html = renderSettingsRulesPage(store);

    expect(html).toContain("Agent 路由策略");
    expect(html).toContain("Email analysis to nova");
    expect(html).toContain("email_analysis");
    expect(html).toContain("nova");
    expect(html).toContain("active");
  });

  it("renders policy action buttons and safety sections", () => {
    const store = createAutomationHubStore();
    const html = renderSettingsRulesPage(store);

    expect(html).toContain("启用 policy");
    expect(html).toContain("停用 policy");
    expect(html).toContain("切换人工审批");
    expect(html).toContain("调整风险上限 mock");
    expect(html).toContain("查看 fallback agents");
    expect(html).toContain("Mock / Real API 边界");
    expect(html).toContain("高风险任务自动执行");
  });
});
