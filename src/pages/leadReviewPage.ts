import { actionBar, mockActionButton } from "../components/actionButtons";
import { safetyBanner } from "../components/layout";
import { renderMutationFeedback } from "../components/mutationFeedback";
import { riskBadge } from "../components/riskBadge";
import { approvalBadge } from "../components/statusBadge";
import { renderTable } from "../components/tables";
import type { AutomationHubStore } from "../store/automationHubStore";
import { byId, empty } from "../utils/collection";

export function renderLeadReviewPage(store: AutomationHubStore): string {
  const rows = store.getLeads().map((lead) => {
    const unit = byId(store.getBusinessUnits(), lead.business_unit_id);
    const client = byId(store.getClients(), lead.client_id);
    const sourceEmail = store.getEmailMessages().find((message) => message.matched_lead_id === lead.id);
    const candidate = sourceEmail
      ? store.getCustomerCandidates().find((item) => item.source_email_message_id === sourceEmail.id)
      : undefined;
    return [
      `<strong>${lead.lead_name}</strong><br><small>${empty(lead.company_name)}</small>`,
      `${lead.source_type}<br><small>${lead.source_platform}</small><br><small>${sourceEmail?.subject ?? "无 source email"}</small>`,
      `${unit?.name ?? "未知"}<br><small>${client?.client_name ?? "无客户"}</small>`,
      lead.duplicate_check_status,
      `${riskBadge(lead.risk_level)}<br><small>Customer Candidate: ${candidate?.id ?? "无"}</small>`,
      `${approvalBadge(lead.human_approval_required)}${actionBar([
        mockActionButton("通过线索", "approve-lead", lead.id),
        mockActionButton("标记不合格", "disqualify-lead", lead.id),
        mockActionButton("标记重复", "mark-duplicate-lead", lead.id),
        mockActionButton("加入 HubSpot 同步队列", "queue-lead-hubspot", lead.id),
        mockActionButton("创建跟进任务", "create-follow-up", lead.id)
      ])}`
    ];
  });

  return `
    ${safetyBanner()}
    ${renderMutationFeedback(store.getPageFeedback("lead-review"))}
    <section class="panel">
      <h2>线索审核</h2>
      ${renderTable(["线索", "来源", "业务上下文", "去重检查", "AI / 风险", "审批"], rows)}
    </section>
  `;
}
