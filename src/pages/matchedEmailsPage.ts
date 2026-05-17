import { recordCard } from "../components/cards";
import { actionBar, mockActionButton } from "../components/actionButtons";
import { renderMutationFeedback } from "../components/mutationFeedback";
import { riskBadge } from "../components/riskBadge";
import { statusBadge } from "../components/statusBadge";
import type { AutomationHubStore } from "../store/automationHubStore";
import { byId } from "../utils/collection";

export function renderMatchedEmailsPage(store: AutomationHubStore): string {
  return `
    ${renderMutationFeedback(store.getPageFeedback("matched-emails"))}
    <section class="panel">
      <h2>匹配邮件</h2>
      <p class="muted">邮件来自 mock/read-only fetch。页面只展示入站消息，不创建 outbound email。</p>
      <div class="card-grid">
        ${store
          .getEmailMessages()
          .map((message) => {
            const account = byId(store.getMailAccountProfiles(), message.mail_account_id) ?? byId(store.getMailAccounts(), message.mail_account_id);
            const lead = byId(store.getLeads(), message.matched_lead_id);
            const match = store.matchEmailIntakeRules(message);
            const candidate = store.getCustomerCandidates().find((item) => item.source_email_message_id === message.id);
            const analysis = store.getEmailAnalysisResults().find((item) => item.email_message_id === message.id);
            const draft = store.getAIReplyDrafts().find((item) => item.email_message_id === message.id);
            const followUp = analysis
              ? store.getFollowUpTasks().find((item) => item.task_title.includes(analysis.category))
              : undefined;
            return recordCard(
              `
                <div class="record-title">
                  <strong>${message.subject}</strong>
                  ${riskBadge(message.risk_level)}
                </div>
                <p>${message.from_email} -> ${message.to_emails.join(", ")}</p>
                <p class="muted">${message.body_preview}</p>
                <div class="meta-grid">
                  <span>邮箱</span><b>${account?.account_name ?? "未知"}</b>
                  <span>Message ID</span><b>${message.provider_message_id}</b>
                  <span>Thread ID</span><b>${message.thread_id}</b>
                  <span>匹配线索</span><b>${lead?.lead_name ?? "无"}</b>
                  <span>同步</span><b>${message.sync_status}</b>
                  <span>审批</span><b>${message.human_approval_required ? "必须审批" : "未触发"}</b>
                  <span>Dedupe</span><b>${message.sync_status === "mock_imported" || message.sync_status === "needs_review" ? "saved" : "ignored"}</b>
                  <span>匹配规则</span><b>${match.matched_rule_name ?? "无匹配"}</b>
                  <span>Customer Candidate</span><b>${candidate?.id ?? "未生成"}</b>
                  <span>Analysis</span><b>${analysis?.analysis_status ?? "未生成"}</b>
                  <span>Draft / Follow-up</span><b>${draft ? "draft 已生成" : "draft 未生成"} / ${followUp ? "follow-up 已生成" : "follow-up 未生成"}</b>
                </div>
                <div class="chips">${message.risk_flags.map((flag) => statusBadge(flag, "danger")).join("")}</div>
                ${actionBar([
                  mockActionButton("处理为 Lead Inbox", "email-map-to-lead-inbox", message.id),
                  mockActionButton("批量处理当前账号邮件", "email-process-account-to-lead-inbox", message.id),
                  mockActionButton("查看匹配规则", "email-view-intake-rules", message.id),
                  mockActionButton("查看 customer candidate", "email-view-customer-candidate", message.id)
                ])}
              `,
              { danger: message.human_approval_required }
            );
          })
          .join("")}
      </div>
    </section>
  `;
}
