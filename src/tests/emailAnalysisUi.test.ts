import { describe, expect, it } from "vitest";
import { renderAiDraftReviewPage } from "../pages/aiDraftReviewPage";
import { renderAutomationTasksPage } from "../pages/automationTasksPage";
import { renderDashboardPage } from "../pages/dashboardPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("email analysis UI", () => {
  it("Automation Tasks page shows email analysis actions", () => {
    const store = createAutomationHubStore();
    store.mapEmailToLeadInbox("email-gmail-high-risk-001");
    const html = renderAutomationTasksPage(store);

    expect(html).toContain("分配给 nova");
    expect(html).toContain("运行 email analysis dry-run");
    expect(html).toContain("生成 reply draft");
  });

  it("AI Draft Review shows pending draft from email_analysis", () => {
    const store = createAutomationHubStore();
    const mapped = store.mapEmailToLeadInbox("email-gmail-high-risk-001");
    store.processEmailAnalysisTaskEndToEnd(mapped.entity!.automation_task_id!, "profile-nova-local");

    const html = renderAiDraftReviewPage(store);
    expect(html).toContain("来源：email_analysis");
    expect(html).toContain("pending_review");
  });

  it("Dashboard shows email analysis and draft summary", () => {
    const html = renderDashboardPage(createAutomationHubStore());

    expect(html).toContain("Pending email_analysis");
    expect(html).toContain("Completed email analysis");
    expect(html).toContain("High-risk email drafts");
  });
});
