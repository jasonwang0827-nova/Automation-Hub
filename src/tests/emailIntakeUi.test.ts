import { describe, expect, it } from "vitest";
import { renderAutomationTasksPage } from "../pages/automationTasksPage";
import { renderDashboardPage } from "../pages/dashboardPage";
import { renderLeadInboxPage } from "../pages/leadInboxPage";
import { renderMatchedEmailsPage } from "../pages/matchedEmailsPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("email intake UI", () => {
  it("Matched Emails page shows process action", () => {
    const html = renderMatchedEmailsPage(createAutomationHubStore());

    expect(html).toContain("处理为 Lead Inbox");
    expect(html).toContain("查看匹配规则");
    expect(html).toContain("查看 customer candidate");
  });

  it("Lead Inbox page can show mapped source email metadata", () => {
    const store = createAutomationHubStore();
    store.mapEmailToLeadInbox("email-gmail-high-risk-001");
    const html = renderLeadInboxPage(store);

    expect(html).toContain("Source Email");
    expect(html).toContain("匹配规则");
    expect(html).toContain("Customer Candidate");
  });

  it("Automation Tasks page shows email_analysis tasks created from email", () => {
    const store = createAutomationHubStore();
    store.mapEmailToLeadInbox("email-gmail-high-risk-001");

    expect(renderAutomationTasksPage(store)).toContain("email_analysis");
  });

  it("Dashboard shows pending email_analysis task count", () => {
    const store = createAutomationHubStore();

    expect(renderDashboardPage(store)).toContain("Pending email_analysis");
  });
});
