import { describe, expect, it } from "vitest";
import { renderSystemHealthPage } from "../pages/systemHealthPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("System Health OpenClaw capability section", () => {
  it("renders OpenClaw CLI capability detection section", () => {
    const store = createAutomationHubStore();
    const html = renderSystemHealthPage(store);

    expect(html).toContain("OpenClaw CLI 能力检测");
    expect(html).toContain("仅检测环境，不执行任务");
    expect(html).toContain("真实 OpenClaw 执行仍然关闭");
    expect(html).toContain("不会发送邮件");
    expect(html).toContain("不会写入 HubSpot");
    expect(html).toContain("运行 OpenClaw 能力检测");
  });
});
