import { recordCard } from "../components/cards";
import { safetyBanner } from "../components/layout";
import { renderMutationFeedback } from "../components/mutationFeedback";
import { approvalBadge } from "../components/statusBadge";
import { riskBadge } from "../components/riskBadge";
import { sectionHeader } from "../components/sectionHeader";
import type { AutomationHubStore } from "../store/automationHubStore";
import type { LeadInboxItem } from "../types/domain";
import { byId, empty } from "../utils/collection";

function renderLeadInboxCard(store: AutomationHubStore, item: LeadInboxItem): string {
  const lead = byId(store.getLeads(), item.lead_id);
  if (!lead) return "";
  const agent = byId(store.getAutomationAgents(), item.assigned_agent_id);
  const sourceEmail = store.getEmailMessages().find((message) => message.matched_lead_id === lead.id);
  const processingLog = sourceEmail
    ? store.getEmailIntakeProcessingLogs().find((log) => log.email_message_id === sourceEmail.id)
    : undefined;
  const rule = processingLog?.matched_rule_id ? byId(store.getEmailIntakeRules(), processingLog.matched_rule_id) : undefined;
  const candidate = sourceEmail
    ? store.getCustomerCandidates().find((item) => item.source_email_message_id === sourceEmail.id)
    : undefined;
  const analysis = sourceEmail ? store.getEmailAnalysisResults().find((item) => item.email_message_id === sourceEmail.id) : undefined;
  const draft = sourceEmail ? store.getAIReplyDrafts().find((item) => item.email_message_id === sourceEmail.id) : undefined;

  return recordCard(`
    <div class="record-title">
      <strong>${lead.lead_name}</strong>
      ${riskBadge(lead.risk_level)}
    </div>
    <p>${empty(lead.company_name)} · ${lead.source_platform}</p>
    <div class="meta-grid">
      <span>状态</span><b>${item.inbox_status}</b>
      <span>去重</span><b>${lead.duplicate_check_status}</b>
      <span>置信度</span><b>${Math.round(lead.confidence_score * 100)}%</b>
      <span>Agent</span><b>${agent ? agent.agent_name : "无"}</b>
      <span>Source Email</span><b>${sourceEmail?.subject ?? "无"}</b>
      <span>匹配规则</span><b>${rule?.rule_name ?? "无"}</b>
      <span>关键词</span><b>${sourceEmail?.risk_flags.join(", ") || "无"}</b>
      <span>Customer Candidate</span><b>${candidate?.id ?? "无"}</b>
      <span>Analysis / Draft</span><b>${analysis?.analysis_status ?? "未生成"} / ${draft?.draft_status ?? "无草稿"}</b>
    </div>
    <p class="muted">${item.recommended_action}</p>
    ${approvalBadge(item.human_approval_required)}
  `);
}

export function renderLeadInboxPage(store: AutomationHubStore): string {
  return `
    ${safetyBanner()}
    ${renderMutationFeedback(store.getPageFeedback("lead-inbox"))}
    <section class="panel">
      ${sectionHeader("线索收件箱", "所有多来源线索在进入 CRM 同步前的暂存队列。")}
      <div class="card-grid">
        ${store.getLeadInbox().map((item) => renderLeadInboxCard(store, item)).join("")}
      </div>
    </section>
  `;
}
