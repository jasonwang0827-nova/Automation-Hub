import { describe, expect, it } from "vitest";
import { renderAiDraftReviewPage } from "../pages/aiDraftReviewPage";
import { renderDashboardPage } from "../pages/dashboardPage";
import { renderEmailApprovalWorkspacePage } from "../pages/emailApprovalWorkspacePage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("email approval workspace UI", () => {
  it("renders the Email Approval Workspace page", () => {
    const store = createAutomationHubStore();
    const mapped = store.mapEmailToLeadInbox("email-gmail-high-risk-001");
    const analysis = store.processEmailAnalysisTaskEndToEnd(mapped.entity!.automation_task_id!, "profile-nova-local");
    const workspace = store.createApprovalWorkspaceItemFromAnalysis(analysis.entity!.id);
    store.prepareHubSpotManualHandoff(workspace.entity!.id);

    const html = renderEmailApprovalWorkspacePage(store);

    expect(html).toContain("邮件审核工作台");
    expect(html).toContain("Source Email");
    expect(html).toContain("Customer Candidate");
    expect(html).toContain("HubSpot Manual Handoff Card");
    expect(html).toContain("批准为可人工发送");
  });

  it("AI Draft Review can show join workspace action and workspace status", () => {
    const store = createAutomationHubStore();
    const mapped = store.mapEmailToLeadInbox("email-gmail-high-risk-001");
    const analysis = store.processEmailAnalysisTaskEndToEnd(mapped.entity!.automation_task_id!, "profile-nova-local");
    store.createApprovalWorkspaceItemFromAnalysis(analysis.entity!.id);

    const html = renderAiDraftReviewPage(store);

    expect(html).toContain("加入审核工作台");
    expect(html).toContain("邮件审核工作台：pending_review");
  });

  it("Dashboard shows approval workspace and manual HubSpot handoff summaries", () => {
    const html = renderDashboardPage(createAutomationHubStore());

    expect(html).toContain("邮件审核待处理");
    expect(html).toContain("HubSpot 手工卡");
    expect(html).toContain("HubSpot 已人工录入");
  });
});
