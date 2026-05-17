import { describe, expect, it } from "vitest";
import { renderDashboardPage } from "../pages/dashboardPage";
import { renderMailAccountsPage } from "../pages/mailAccountsPage";
import { renderMatchedEmailsPage } from "../pages/matchedEmailsPage";
import { renderSystemHealthPage } from "../pages/systemHealthPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("mail read-only UI", () => {
  it("mail accounts page shows read-only profiles and actions", () => {
    const html = renderMailAccountsPage(createAutomationHubStore());

    expect(html).toContain("Cyberskin Sales Gmail");
    expect(html).toContain("Client Demo Outlook");
    expect(html).toContain("验证只读能力");
    expect(html).toContain("测试发送 blocked");
  });

  it("matched emails page can display fetched messages", () => {
    const store = createAutomationHubStore();
    store.fetchMailAccountReadOnly("mail-profile-cyberskin-sales-gmail");
    const html = renderMatchedEmailsPage(store);

    expect(html).toContain("Bulk quote request");
    expect(html).toContain("Message ID");
    expect(html).toContain("Dedupe");
  });

  it("system health and dashboard show email send disabled", () => {
    const store = createAutomationHubStore();

    expect(renderSystemHealthPage(store)).toContain("邮件 Read-only 边界");
    expect(renderSystemHealthPage(store)).toContain("真实发送 disabled");
    expect(renderDashboardPage(store)).toContain("最近读取邮件数量");
  });
});
