import { describe, expect, it } from "vitest";
import { renderEmailApprovalWorkspacePage } from "../pages/emailApprovalWorkspacePage";
import { createAutomationHubStore } from "../store/automationHubStore";

function seedQueue() {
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
  const record = store.prepareManualEmailSend(workspace.id).entity!;
  store.markManualEmailSent(record.id);
  return store;
}

describe("email approval queue filters", () => {
  it("reviewer queue can filter pending / needs_revision / approved / high-risk / sent", () => {
    const store = seedQueue();

    ["pending_review", "needs_revision", "approved_for_manual_send", "high-risk", "manually_sent", "skipped"].forEach((filter) => {
      store.setEmailApprovalQueueFilter(filter);
      expect(renderEmailApprovalWorkspacePage(store)).toContain(filter);
    });
  });
});
