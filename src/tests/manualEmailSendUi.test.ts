import { describe, expect, it } from "vitest";
import { renderDashboardPage } from "../pages/dashboardPage";
import { renderEmailApprovalWorkspacePage } from "../pages/emailApprovalWorkspacePage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("manual email send UI", () => {
  it("Email Approval Workspace shows manual send controls and no-auto-send warning", () => {
    const store = createAutomationHubStore();
    const message = store.getEmailMessages().find((item) => item.id === "email-gmail-high-risk-001")!;
    message.subject = "Wholesale quote request";
    message.body_preview = "Please send wholesale catalog and quote information.";
    message.risk_level = "low";
    message.risk_flags = [];
    message.human_approval_required = false;
    const mapped = store.mapEmailToLeadInbox(message.id);
    const analysis = store.processEmailAnalysisTaskEndToEnd(mapped.entity!.automation_task_id!, "profile-nova-local");
    const workspace = store.createApprovalWorkspaceItemFromAnalysis(analysis.entity!.id).entity!;
    store.approveDraftForManualSend(workspace.id);
    store.prepareManualEmailSend(workspace.id);

    const html = renderEmailApprovalWorkspacePage(store);

    expect(html).toContain("系统不会自动发送邮件");
    expect(html).toContain("复制邮件正文");
    expect(html).toContain("导出邮件草稿 mock");
    expect(html).toContain("标记为已人工发送");
  });

  it("Dashboard shows manual send summaries", () => {
    const html = renderDashboardPage(createAutomationHubStore());

    expect(html).toContain("准备人工发送");
    expect(html).toContain("已人工发送标记");
  });
});
