import { actionBar, mockActionButton } from "../components/actionButtons";
import { recordCard } from "../components/cards";
import { safetyBanner } from "../components/layout";
import { renderMutationFeedback } from "../components/mutationFeedback";
import { riskBadge } from "../components/riskBadge";
import { approvalBadge, statusBadge } from "../components/statusBadge";
import type { AutomationHubStore } from "../store/automationHubStore";
import type { EmailApprovalWorkspaceItem, HubSpotManualHandoffCard, ManualEmailSendRecord } from "../types/domain";
import { byId, empty } from "../utils/collection";

function renderHandoffCard(card: HubSpotManualHandoffCard): string {
  return recordCard(`
    <div class="record-title">
      <strong>HubSpot Manual Handoff Card</strong>
      ${statusBadge(card.status, card.status === "manually_entered" ? "success" : "warning")}
    </div>
    <div class="meta-grid">
      <span>Contact</span><b>${card.contact_name} · ${card.contact_email}</b>
      <span>Company</span><b>${empty(card.company_name)}</b>
      <span>Website</span><b>${empty(card.website)}</b>
      <span>Source</span><b>${card.source}</b>
      <span>Deal</span><b>${card.suggested_deal_name}</b>
      <span>Follow-up</span><b>${empty(card.suggested_follow_up_date)}</b>
      <span>Risk</span><b>${card.risk_level}</b>
    </div>
    <p><strong>Lead summary</strong></p>
    <p class="muted">${card.lead_summary}</p>
    <p><strong>Suggested note</strong></p>
    <pre class="json-viewer">${card.suggested_note}</pre>
    <p><strong>Suggested task</strong></p>
    <p class="muted">${card.suggested_task}</p>
    <div class="stack-list">
      ${card.copy_blocks
        .map(
          (block) => `
            <div class="list-row">
              <span>${block.title}<br><small>${block.body.replace(/\n/g, "<br>")}</small></span>
              <span>${block.copied_at ? statusBadge("已复制", "success") : statusBadge("未复制", "info")}</span>
            </div>
          `
        )
        .join("")}
    </div>
    ${actionBar([
      mockActionButton("复制 Contact 信息", "hubspot-copy-contact", card.id),
      mockActionButton("复制 Company 信息", "hubspot-copy-company", card.id),
      mockActionButton("复制 Note 内容", "hubspot-copy-note", card.id),
      mockActionButton("复制 Task 内容", "hubspot-copy-task", card.id),
      mockActionButton("复制 Deal 内容", "hubspot-copy-deal", card.id),
      mockActionButton("标记已人工录入 HubSpot", "hubspot-mark-entered", card.id),
      mockActionButton("暂不录入 HubSpot", "hubspot-skip-handoff", card.id)
    ])}
  `);
}

function renderManualEmailSend(record: ManualEmailSendRecord | undefined): string {
  if (!record) {
    return `
      <p class="muted">尚未准备人工发送。只有 approved_for_manual_send 的低风险审核项可以创建发送记录。</p>
      <p class="warning-text">系统不会自动发送邮件。复制/导出只是本地 mock/export。</p>
    `;
  }
  return recordCard(`
    <div class="record-title">
      <strong>人工发送</strong>
      ${statusBadge(record.send_status, record.send_status === "manually_sent" ? "success" : "warning")}
    </div>
    <div class="meta-grid">
      <span>To</span><b>${record.to_email}</b>
      <span>CC</span><b>${record.cc.join(", ") || "无"}</b>
      <span>Subject</span><b>${record.subject}</b>
      <span>manually_sent_at</span><b>${empty(record.manually_sent_at)}</b>
      <span>Follow-up</span><b>${empty(record.follow_up_task_id)}</b>
    </div>
    <blockquote>${record.body}</blockquote>
    <p class="warning-text">请确认你已经在邮箱中手动发送。这里的“已人工发送”只是本地状态，不代表系统真实发送。</p>
    <div class="stack-list">
      ${record.copy_blocks.map((block) => `<div class="list-row"><span>${block.title}</span>${block.copied_at ? statusBadge("已复制", "success") : statusBadge("未复制", "info")}</div>`).join("")}
      ${record.export_blocks.map((block) => `<div class="list-row"><span>${block.file_name}</span>${block.exported_at ? statusBadge("已导出", "success") : statusBadge("未导出", "info")}</div>`).join("")}
    </div>
    ${actionBar([
      mockActionButton("复制邮件正文", "manual-email-copy-draft", record.id),
      mockActionButton("导出邮件草稿 mock", "manual-email-export-draft", record.id),
      mockActionButton("标记为已人工发送", "manual-email-mark-sent", record.id),
      mockActionButton("跳过发送", "manual-email-skip", record.id),
      mockActionButton("创建发送后跟进任务", "manual-email-create-follow-up", record.id)
    ])}
  `);
}

function matchesQueueFilter(item: EmailApprovalWorkspaceItem, record: ManualEmailSendRecord | undefined, filter: string): boolean {
  if (filter === "all") return true;
  if (filter === "high-risk") return item.risk_level === "high";
  if (filter === "ready_for_manual_send") return record?.send_status === "ready_for_manual_send";
  if (filter === "manually_sent") return record?.send_status === "manually_sent";
  if (filter === "skipped") return item.approval_status === "skipped" || record?.send_status === "skipped";
  return item.approval_status === filter;
}

export function renderEmailApprovalWorkspacePage(store: AutomationHubStore): string {
  const items = store.getEmailApprovalWorkspaceItems();
  const activeFilter = store.getEmailApprovalQueueFilter();
  const records = store.getManualEmailSendRecords();
  const queueFilters = [
    ["all", "全部"],
    ["pending_review", "pending_review"],
    ["needs_revision", "needs_revision"],
    ["approved_for_manual_send", "approved_for_manual_send"],
    ["high-risk", "high-risk"],
    ["ready_for_manual_send", "ready_for_manual_send"],
    ["manually_sent", "manually_sent"],
    ["skipped", "skipped"]
  ];
  const visibleItems = items.filter((item) => matchesQueueFilter(item, records.find((record) => record.workspace_item_id === item.id), activeFilter));
  return `
    ${safetyBanner()}
    ${renderMutationFeedback(store.getPageFeedback("email-approval-workspace"))}
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2>邮件审核工作台</h2>
          <p>Source Email、Customer Candidate、Lead Inbox、Email Analysis、Reply Draft、Follow-up Task 和 HubSpot Manual Handoff 在同一页人工审核。</p>
        </div>
        ${statusBadge("不发送邮件 / 不写 HubSpot", "success")}
      </div>
      <p class="warning-text">系统不会自动发送邮件。人工发送需要复制/导出草稿后，由用户在邮箱中手动发送。</p>
      <div class="action-bar">
        ${queueFilters
          .map(([filter, label]) => mockActionButton(`${activeFilter === filter ? "✓ " : ""}${label}`, "email-approval-filter", filter))
          .join("")}
      </div>
      <div class="card-grid">
        ${visibleItems.length === 0 ? recordCard("<strong>暂无审核项</strong><p class=\"muted\">请先在 AI 草稿审核页面把 email_analysis 加入审核工作台，或切换筛选。</p>") : ""}
        ${visibleItems
          .map((item) => {
            const message = byId(store.getEmailMessages(), item.source_email_message_id);
            const candidate = byId(store.getCustomerCandidates(), item.customer_candidate_id);
            const inboxItem = byId(store.getLeadInboxItems(), item.lead_inbox_item_id);
            const analysis = byId(store.getEmailAnalysisResults(), item.email_analysis_result_id);
            const draft = byId(store.getAIReplyDrafts(), item.ai_reply_draft_id);
            const followUp = byId(store.getFollowUpTasks(), item.follow_up_task_id);
            const handoff = store.getHubSpotManualHandoffCards().find((card) => card.workspace_item_id === item.id);
            const manualSend = records.find((record) => record.workspace_item_id === item.id);
            return recordCard(
              `
                <div class="record-title">
                  <strong>${message?.subject ?? item.id}</strong>
                  ${riskBadge(item.risk_level)}
                  ${statusBadge(item.approval_status, item.approval_status === "approved_for_manual_send" ? "success" : "warning")}
                </div>
                <div class="meta-grid">
                  <span>Source Email</span><b>${message?.from_email ?? "未知"} · ${message?.subject ?? "未知"}</b>
                  <span>Customer Candidate</span><b>${candidate ? `${candidate.contact_name} / ${candidate.company_name ?? candidate.sender_domain}` : "未生成"}</b>
                  <span>Lead Inbox</span><b>${inboxItem?.id ?? "未关联"} · ${inboxItem?.inbox_status ?? "无"}</b>
                  <span>Email Analysis</span><b>${analysis?.analysis_status ?? "未生成"} · ${analysis?.category ?? "无"}</b>
                  <span>Reply Draft</span><b>${draft?.draft_status ?? "未生成"}</b>
                  <span>Follow-up</span><b>${followUp ? `${followUp.task_status} · ${empty(followUp.due_at)}` : "未生成"}</b>
                  <span>HubSpot handoff</span><b>${handoff?.status ?? "未生成"}</b>
                  <span>人工发送</span><b>${manualSend?.send_status ?? "未准备"}</b>
                </div>
                ${approvalBadge(item.human_approval_required)}
                <section class="subsection">
                  <h3>Source Email</h3>
                  <p><strong>${message?.subject ?? "未知邮件"}</strong></p>
                  <p class="muted">${message?.body_preview ?? "无内容摘要"}</p>
                </section>
                <section class="subsection">
                  <h3>Customer Candidate</h3>
                  <p>${candidate ? `${candidate.contact_name} · ${candidate.email_address} · ${candidate.company_name ?? candidate.sender_domain}` : "暂无 customer candidate"}</p>
                </section>
                <section class="subsection">
                  <h3>Lead Inbox 元数据</h3>
                  <p>${inboxItem ? `状态：${inboxItem.inbox_status} · 推荐动作：${inboxItem.recommended_action}` : "暂无 Lead Inbox item"}</p>
                </section>
                <section class="subsection">
                  <h3>Email Analysis Summary</h3>
                  <p>${analysis?.summary ?? "暂无分析结果"}</p>
                  <p class="muted">Suggested Action：${analysis?.suggested_action ?? "无"}</p>
                </section>
                <section class="subsection">
                  <h3>Reply Draft</h3>
                  <blockquote>${draft?.body ?? "暂无草稿"}</blockquote>
                </section>
                <section class="subsection">
                  <h3>Follow-up Task</h3>
                  <p>${followUp ? `${followUp.task_title} · ${followUp.task_status} · ${empty(followUp.due_at)}` : "暂无跟进任务"}</p>
                </section>
                <section class="subsection">
                  <h3>HubSpot Manual Handoff Card</h3>
                  ${handoff ? renderHandoffCard(handoff) : "<p class=\"muted\">尚未生成，只会生成可复制文本，不调用 HubSpot API。</p>"}
                </section>
                <section class="subsection">
                  <h3>人工发送</h3>
                  ${renderManualEmailSend(manualSend)}
                </section>
                ${actionBar([
                  mockActionButton("批准为可人工发送", "approval-approve-manual-send", item.id),
                  mockActionButton("要求修改草稿", "approval-request-revision", item.id),
                  mockActionButton("跳过", "approval-skip-item", item.id),
                  mockActionButton("添加审核备注", "approval-add-notes", item.id),
                  mockActionButton("生成 HubSpot 人工录入卡", "approval-create-hubspot-handoff", item.id),
                  mockActionButton("准备人工发送", "manual-email-prepare-send", item.id)
                ])}
              `,
              { danger: item.risk_level === "high" || item.human_approval_required }
            );
          })
          .join("")}
      </div>
    </section>
  `;
}
