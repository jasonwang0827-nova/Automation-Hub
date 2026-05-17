import "./styles.css";
import { renderActivityTimelinePage } from "./pages/activityTimelinePage";
import { renderAiDraftReviewPage } from "./pages/aiDraftReviewPage";
import { renderAutomationAgentsPage } from "./pages/automationAgentsPage";
import { renderAutomationTasksPage } from "./pages/automationTasksPage";
import { renderDashboardPage } from "./pages/dashboardPage";
import { renderEmailApprovalWorkspacePage } from "./pages/emailApprovalWorkspacePage";
import { renderFollowUpTasksPage } from "./pages/followUpTasksPage";
import { renderHubSpotSyncQueuePage } from "./pages/hubSpotSyncQueuePage";
import { renderLeadInboxPage } from "./pages/leadInboxPage";
import { renderLeadReviewPage } from "./pages/leadReviewPage";
import { renderMailAccountsPage } from "./pages/mailAccountsPage";
import { renderMatchedEmailsPage } from "./pages/matchedEmailsPage";
import { renderOpenClawPreviewPage } from "./pages/openClawPreviewPage";
import { renderSettingsRulesPage } from "./pages/settingsRulesPage";
import { renderSystemHealthPage } from "./pages/systemHealthPage";
import { DEFAULT_ENVIRONMENT_MODE } from "./config/environment";
import { createAutomationHubStore, type PageFeedbackKey } from "./store/automationHubStore";
import type { MutationResult } from "./types/mutation";

const automationHubStore = createAutomationHubStore(undefined, DEFAULT_ENVIRONMENT_MODE);

const views = [
  { id: "dashboard", label: "仪表盘", render: renderDashboardPage },
  { id: "lead-inbox", label: "线索收件箱", render: renderLeadInboxPage },
  { id: "lead-review", label: "线索审核", render: renderLeadReviewPage },
  { id: "mail-accounts", label: "邮箱账号", render: renderMailAccountsPage },
  { id: "automation-agents", label: "自动化 Agents", render: renderAutomationAgentsPage },
  { id: "automation-tasks", label: "自动化任务", render: renderAutomationTasksPage },
  { id: "openclaw-preview", label: "OpenClaw 任务预览", render: renderOpenClawPreviewPage },
  { id: "matched-emails", label: "匹配邮件", render: renderMatchedEmailsPage },
  { id: "email-approval-workspace", label: "邮件审核工作台", render: renderEmailApprovalWorkspacePage },
  { id: "ai-draft-review", label: "AI 草稿审核", render: renderAiDraftReviewPage },
  { id: "follow-up-tasks", label: "跟进任务", render: renderFollowUpTasksPage },
  { id: "hubspot-sync", label: "HubSpot 同步队列", render: renderHubSpotSyncQueuePage },
  { id: "activity-timeline", label: "活动时间线", render: renderActivityTimelinePage },
  { id: "settings-rules", label: "设置 / 规则", render: renderSettingsRulesPage },
  { id: "system-health", label: "系统健康", render: renderSystemHealthPage }
] as const;

type ViewId = (typeof views)[number]["id"];

const appElement = document.querySelector<HTMLElement>("#app");
const navElement = document.querySelector<HTMLElement>("#nav");
const pageTitleElement = document.querySelector<HTMLElement>("#page-title");

if (!appElement || !navElement || !pageTitleElement) {
  throw new Error("Automation Hub root elements are missing.");
}

const app = appElement;
const nav = navElement;
const pageTitle = pageTitleElement;

function getView(viewId: ViewId) {
  return views.find((view) => view.id === viewId) ?? views[0];
}

function renderNav(activeId: ViewId): void {
  nav.innerHTML = views
    .map(
      (view) =>
        `<button class="nav-item ${view.id === activeId ? "active" : ""}" data-view="${view.id}">${view.label}</button>`
    )
    .join("");
}

function renderShell(viewId: ViewId): void {
  const view = getView(viewId);
  pageTitle.textContent = view.label;
  renderNav(view.id);
  app.innerHTML = view.render(automationHubStore);
}

function handleMockAction(action: string, id: string): MutationResult<unknown> | Promise<MutationResult<unknown>> | undefined {
  switch (action) {
    case "approve-lead":
      return automationHubStore.approveLead(id);
    case "disqualify-lead":
      return automationHubStore.disqualifyLead(id, "Mock 标记：暂不符合当前 ICP");
    case "mark-duplicate-lead": {
      const duplicateOfId = automationHubStore.getLeads().find((lead) => lead.id !== id)?.id ?? id;
      return automationHubStore.markDuplicateLead(id, duplicateOfId);
    }
    case "queue-lead-hubspot":
      return automationHubStore.moveLeadToHubSpotSyncQueue(id);
    case "create-follow-up": {
      const lead = automationHubStore.getLeads().find((item) => item.id === id);
      if (lead) {
        return automationHubStore.createFollowUpTask({
          lead_id: lead.id,
          customer_id: automationHubStore.getCustomers().find((customer) => customer.lead_id === lead.id)?.id ?? null,
          assigned_user_id: "mock-user",
          task_title: `跟进 ${lead.lead_name}`,
          due_at: null
        });
      }
      break;
    }
    case "approve-draft":
      return automationHubStore.approveDraft(id);
    case "reject-draft":
      return automationHubStore.rejectDraft(id, "Mock 拒绝：内容需要人工重写");
    case "draft-needs-review":
      return automationHubStore.markDraftNeedsReview(id);
    case "edit-draft":
      return automationHubStore.editDraft(id, "Mock 编辑后的草稿：请人工确认价格、库存、付款和售后条款后再回复。");
    case "assign-task": {
      const agentId = automationHubStore.getAutomationAgents().find((agent) => agent.status === "online")?.id;
      if (agentId) return automationHubStore.assignTaskToAgent(id, agentId);
      break;
    }
    case "route-task":
      return automationHubStore.routeTask(id);
    case "execute-task-mock":
      return automationHubStore.executeTaskMock(id);
    case "complete-task-mock":
      return automationHubStore.completeTaskWithMockResult(id);
    case "task-running":
      return automationHubStore.markTaskRunning(id);
    case "task-completed":
      return automationHubStore.markTaskCompleted(id, { mock: true, summary: "Mock task completed from UI." });
    case "task-failed":
      return automationHubStore.markTaskFailed(id, "Mock failure from UI action.");
    case "complete-follow-up":
      return automationHubStore.completeFollowUpTask(id);
    case "reschedule-follow-up":
      return automationHubStore.rescheduleFollowUpTask(id, new Date(Date.now() + 86400000).toISOString());
    case "hubspot-ready":
      return automationHubStore.markHubSpotSyncReady(id);
    case "hubspot-blocked":
      return automationHubStore.markHubSpotSyncMockBlocked(id);
    case "activate-policy":
      return automationHubStore.activatePolicy(id);
    case "deactivate-policy":
      return automationHubStore.deactivatePolicy(id);
    case "toggle-policy-approval": {
      const policy = automationHubStore.getAgentRoutingPolicies().find((item) => item.id === id);
      if (policy) return automationHubStore.updatePolicyApprovalFlag(id, !policy.requires_human_approval);
      break;
    }
    case "cycle-policy-risk-limit": {
      const policy = automationHubStore.getAgentRoutingPolicies().find((item) => item.id === id);
      const next = policy?.risk_level_limit === "low" ? "medium" : policy?.risk_level_limit === "medium" ? "high" : "low";
      return automationHubStore.updatePolicyRiskLimit(id, next);
    }
    case "attempt-high-risk-auto-execute":
      return automationHubStore.attemptEnableHighRiskAutoExecute(id);
    case "view-policy-fallback": {
      const policy = automationHubStore.getAgentRoutingPolicies().find((item) => item.id === id);
      if (policy) {
        return automationHubStore.addActivityTimelineItem({
          entity_type: "agent_routing_policy",
          entity_id: policy.id,
          event_type: "routing_policy_fallback_viewed",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Fallback agents: ${policy.fallback_agent_names.join(", ") || "无"}`
        });
      }
      break;
    }
    case "timeline-filter": {
      const [key, rawValue] = id.split(":");
      const value = rawValue === "true" ? true : rawValue;
      if (
        key === "action" ||
        key === "entity_type" ||
        key === "result" ||
        key === "blockedBy" ||
        key === "riskLevel" ||
        key === "actor_type" ||
        key === "agent_name" ||
        key === "search"
      ) {
        automationHubStore.setActivityTimelineFilter(key, value as never);
      }
      if (key === "requiresHumanApproval") {
        automationHubStore.setActivityTimelineFilter(key, value === true);
      }
      return undefined;
    }
    case "timeline-clear-filters":
      automationHubStore.clearActivityTimelineFilters();
      return undefined;
    case "mail-validate-read-only":
      return automationHubStore.validateMailReadOnlyPreflight(id);
    case "mail-fetch-read-only":
      return automationHubStore.fetchMailAccountReadOnly(id);
    case "mail-fetch-all-read-only":
      return automationHubStore.fetchAllActiveReadOnlyMailAccounts();
    case "mail-view-fetch-logs": {
      const account = automationHubStore.getMailAccountProfile(id);
      return automationHubStore.addActivityTimelineItem({
        entity_type: "system",
        entity_id: id,
        entity_label: account?.account_name ?? id,
        event_type: "mail_fetch_logs_viewed",
        actor_type: "human",
        actor_id: "mock-user",
        summary: `Viewed mail fetch logs for ${account?.account_name ?? id}.`,
        action: "mail_fetch_logs_viewed",
        result: "success",
        metadata_json: {
          account_id: id,
          account_name: account?.account_name,
          provider: account?.provider,
          email_address: account?.email_address,
          read_only: true,
          send_enabled: false,
          real_send_enabled: false
        }
      });
    }
    case "mail-send-attempt-blocked":
      return automationHubStore.attemptSendEmailBlocked(id, { mock_ui_action: true });
    case "email-map-to-lead-inbox":
      return automationHubStore.mapEmailToLeadInbox(id);
    case "email-process-account-to-lead-inbox": {
      const message = automationHubStore.getEmailMessages().find((item) => item.id === id);
      return automationHubStore.processReadOnlyFetchedEmails(message?.mail_account_id ?? id);
    }
    case "email-view-intake-rules": {
      const message = automationHubStore.getEmailMessages().find((item) => item.id === id);
      return automationHubStore.addActivityTimelineItem({
        entity_type: "email_message",
        entity_id: id,
        event_type: "email_intake_rules_viewed",
        actor_type: "human",
        actor_id: "mock-user",
        summary: `Viewed email intake rules for ${id}.`,
        action: "email_intake_rules_viewed",
        result: "success",
        email_message_id: id,
        metadata_json: {
          email_message_id: id,
          account_id: message?.mail_account_id,
          rule_count: automationHubStore.getActiveEmailIntakeRules().length
        }
      });
    }
    case "email-view-customer-candidate": {
      const existing = automationHubStore.getCustomerCandidates().find((candidate) => candidate.source_email_message_id === id);
      if (existing) {
        return automationHubStore.addActivityTimelineItem({
          entity_type: "email_message",
          entity_id: id,
          event_type: "customer_candidate_viewed",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Viewed customer candidate ${existing.id}.`,
          action: "customer_candidate_viewed",
          result: "success",
          email_message_id: id,
          metadata_json: { email_message_id: id, customer_candidate_id: existing.id }
        });
      }
      return automationHubStore.extractCustomerCandidate(automationHubStore.getEmailMessages().find((item) => item.id === id)!);
    }
    case "audit-system-health":
      return automationHubStore.auditSystemHealth();
    case "audit-openclaw-capabilities":
      return automationHubStore.auditOpenClawCapabilities();
    case "select-openclaw-profile":
      automationHubStore.setSelectedOpenClawProfileId(id);
      return automationHubStore.addActivityTimelineItem({
        entity_type: "system",
        entity_id: id,
        event_type: "openclaw_profile_selected",
        actor_type: "human",
        actor_id: "mock-user",
        summary: `OpenClaw profile ${id} selected for preview.`,
        action: "openclaw_profile_selected",
        result: "success",
        metadata_json: { profile_id: id, real_execution_enabled: false, safe_detection_only: true }
      });
    case "audit-openclaw-profile":
      return automationHubStore.auditOpenClawProfile(id);
    case "profile-status-active":
      return automationHubStore.updateOpenClawEnvironmentProfileStatus(id, "active");
    case "profile-status-inactive":
      return automationHubStore.updateOpenClawEnvironmentProfileStatus(id, "inactive");
    case "select-openclaw-preview-task":
      automationHubStore.setSelectedOpenClawPreviewTaskId(id);
      return automationHubStore.auditOpenClawTaskPreview(id);
    case "openclaw-preview":
      automationHubStore.setSelectedOpenClawPreviewTaskId(id);
      return automationHubStore.auditOpenClawTaskPreview(id);
    case "openclaw-dry-run-preview":
      automationHubStore.setSelectedOpenClawPreviewTaskId(id);
      return automationHubStore.auditOpenClawDryRunPreview(id);
    case "openclaw-cli-write-payload":
      automationHubStore.setSelectedOpenClawPreviewTaskId(id);
      return automationHubStore.writeOpenClawCliDryRunPayload(id);
    case "openclaw-cli-run-wrapper":
      automationHubStore.setSelectedOpenClawPreviewTaskId(id);
      return automationHubStore.runOpenClawCliDryRunWrapper(id);
    case "openclaw-controlled-dry-run": {
      automationHubStore.setSelectedOpenClawPreviewTaskId(id);
      const profileId = automationHubStore.getSelectedOpenClawProfileId() ?? automationHubStore.getActiveOpenClawEnvironmentProfiles()[0]?.id;
      if (profileId) return automationHubStore.runControlledDryRun(id, profileId);
      break;
    }
    case "automation-task-controlled-dry-run": {
      const task = automationHubStore.getAutomationTasks().find((item) => item.id === id);
      const agent = automationHubStore.getAutomationAgents().find((item) => item.id === task?.assigned_agent_id);
      const profile =
        automationHubStore.getActiveOpenClawEnvironmentProfiles().find((item) => item.agent_name && item.agent_name === agent?.agent_name) ??
        automationHubStore.getActiveOpenClawEnvironmentProfiles()[0];
      if (profile) return automationHubStore.runControlledDryRun(id, profile.id);
      break;
    }
    case "route-email-analysis-task":
      return automationHubStore.routePendingEmailAnalysisTask(id);
    case "run-email-analysis-dry-run": {
      const task = automationHubStore.getAutomationTasks().find((item) => item.id === id);
      const agent = automationHubStore.getAutomationAgents().find((item) => item.id === task?.assigned_agent_id || item.agent_name === "nova");
      const profile =
        automationHubStore.getActiveOpenClawEnvironmentProfiles().find((item) => item.agent_name === agent?.agent_name) ??
        automationHubStore.getActiveOpenClawEnvironmentProfiles()[0];
      if (profile) return automationHubStore.analyzeEmailTaskWithControlledDryRun(id, profile.id);
      break;
    }
    case "generate-email-analysis-result": {
      const task = automationHubStore.getAutomationTasks().find((item) => item.id === id);
      if (task?.result_json) return automationHubStore.generateEmailAnalysisResult(id, task.result_json);
      return automationHubStore.addActivityTimelineItem({
        entity_type: "automation_task",
        entity_id: id,
        event_type: "email_analysis_result_created",
        actor_type: "system",
        actor_id: "email-intelligence",
        summary: "Cannot generate email analysis result before dry-run result exists.",
        action: "email_analysis_result_created",
        result: "blocked",
        reason: "请先运行 email analysis dry-run",
        blockedBy: "lifecycle",
        task_id: id
      });
    }
    case "generate-email-reply-draft": {
      const analysis =
        automationHubStore.getEmailAnalysisResult(id) ??
        automationHubStore.getEmailAnalysisResults().find((item) => item.automation_task_id === id);
      if (analysis) return automationHubStore.generateReplyDraftFromAnalysis(analysis.id);
      break;
    }
    case "generate-email-follow-up": {
      const analysis =
        automationHubStore.getEmailAnalysisResult(id) ??
        automationHubStore.getEmailAnalysisResults().find((item) => item.automation_task_id === id);
      if (analysis) return automationHubStore.generateFollowUpFromAnalysis(analysis.id);
      break;
    }
    case "process-email-analysis-end-to-end": {
      const profile = automationHubStore.getActiveOpenClawEnvironmentProfiles().find((item) => item.agent_name === "nova") ??
        automationHubStore.getActiveOpenClawEnvironmentProfiles()[0];
      if (profile) return automationHubStore.processEmailAnalysisTaskEndToEnd(id, profile.id);
      break;
    }
    case "approval-create-from-analysis":
      return automationHubStore.createApprovalWorkspaceItemFromAnalysis(id);
    case "approval-approve-manual-send":
      return automationHubStore.approveDraftForManualSend(id);
    case "approval-request-revision":
      return automationHubStore.requestDraftRevision(id, "Mock 审核备注：请人工修改草稿后重新提交审核。");
    case "approval-skip-item":
      return automationHubStore.skipApprovalWorkspaceItem(id, "Mock 跳过：当前不处理该邮件审核项。");
    case "approval-add-notes":
      return automationHubStore.addReviewerNotes(id, "Mock 审核备注：已确认该内容只能人工处理，不会自动发送。");
    case "approval-create-hubspot-handoff":
      return automationHubStore.prepareHubSpotManualHandoff(id);
    case "hubspot-copy-contact":
      return automationHubStore.markHubSpotHandoffCopyBlockCopied(id, "contact");
    case "hubspot-copy-company":
      return automationHubStore.markHubSpotHandoffCopyBlockCopied(id, "company");
    case "hubspot-copy-note":
      return automationHubStore.markHubSpotHandoffCopyBlockCopied(id, "note");
    case "hubspot-copy-task":
      return automationHubStore.markHubSpotHandoffCopyBlockCopied(id, "task");
    case "hubspot-copy-deal":
      return automationHubStore.markHubSpotHandoffCopyBlockCopied(id, "deal");
    case "hubspot-mark-entered":
      return automationHubStore.markManualHandoffEntered(id);
    case "hubspot-skip-handoff":
      return automationHubStore.skipHubSpotHandoff(id, "Mock 跳过：暂不人工录入 HubSpot。");
    case "email-approval-filter":
      automationHubStore.setEmailApprovalQueueFilter(id);
      return undefined;
    case "manual-email-prepare-send":
      return automationHubStore.prepareManualEmailSend(id);
    case "manual-email-copy-draft":
      return automationHubStore.copyManualEmailDraft(id);
    case "manual-email-export-draft":
      return automationHubStore.exportManualEmailDraft(id);
    case "manual-email-mark-sent":
      return automationHubStore.markManualEmailSent(id);
    case "manual-email-skip":
      return automationHubStore.skipManualEmailSend(id, "Mock 跳过：用户决定暂不手动发送。");
    case "manual-email-create-follow-up":
      return automationHubStore.createPostSendFollowUp(id);
    case "openclaw-artifact-cleanup":
      return automationHubStore.cleanupOldDryRunArtifacts({ max_items: 20 });
  }
  return undefined;
}

function toPageFeedbackKey(viewId: ViewId): PageFeedbackKey | undefined {
  const feedbackPages = new Set<string>([
    "lead-inbox",
    "lead-review",
    "mail-accounts",
    "automation-agents",
    "automation-tasks",
    "openclaw-preview",
    "matched-emails",
    "email-approval-workspace",
    "ai-draft-review",
    "follow-up-tasks",
    "hubspot-sync",
    "settings-rules",
    "system-health"
  ]);
  return feedbackPages.has(viewId) ? (viewId as PageFeedbackKey) : undefined;
}

nav.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const actionButton = target.closest<HTMLElement>("[data-action]");
  if (actionButton?.dataset.action && actionButton.dataset.id) {
    const activeView = views.find((view) => nav.querySelector(`[data-view="${view.id}"]`)?.classList.contains("active")) ?? views[0];
    const result = await handleMockAction(actionButton.dataset.action, actionButton.dataset.id);
    const pageKey = toPageFeedbackKey(activeView.id);
    if (result && pageKey) {
      automationHubStore.setPageFeedback(pageKey, result);
    }
    renderShell(activeView.id);
    return;
  }
  const button = target.closest<HTMLElement>("[data-view]");
  if (!button) return;
  renderShell(button.dataset.view as ViewId);
});

renderShell("dashboard");
