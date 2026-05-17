import { actionBar, mockActionButton } from "../components/actionButtons";
import { recordCard } from "../components/cards";
import { safetyBanner } from "../components/layout";
import { renderMutationFeedback } from "../components/mutationFeedback";
import { approvalBadge, statusBadge } from "../components/statusBadge";
import type { AutomationHubStore } from "../store/automationHubStore";
import { byId } from "../utils/collection";

export function renderAiDraftReviewPage(store: AutomationHubStore): string {
  return `
    ${safetyBanner()}
    ${renderMutationFeedback(store.getPageFeedback("ai-draft-review"))}
    <section class="panel">
      <h2>AI 草稿审核</h2>
      <div class="card-grid">
        ${store
          .getAIReplyDrafts()
          .map((draft) => {
            const message = byId(store.getEmailMessages(), draft.email_message_id);
            const analysis = store.getEmailAnalysisResults().find((item) => item.email_message_id === draft.email_message_id);
            const workspaceItem = store.getEmailApprovalWorkspaceItems().find((item) => item.ai_reply_draft_id === draft.id);
            return recordCard(
              `
                <div class="record-title">
                  <strong>${draft.subject}</strong>
                  ${statusBadge(draft.draft_status, "warning")}
                </div>
                <p class="muted">关联邮件：${message?.subject ?? "未知"}</p>
                <p class="muted">来源：${analysis ? "email_analysis" : draft.created_by_type} · 摘要：${analysis?.summary ?? "无 analysis summary"}</p>
                <p class="muted">邮件审核工作台：${workspaceItem ? workspaceItem.approval_status : "未加入"}</p>
                <blockquote>${draft.body}</blockquote>
                <div class="chips">${draft.risk_flags.map((flag) => statusBadge(flag, "danger")).join("")}</div>
                ${approvalBadge(draft.human_approval_required)}
                ${actionBar([
                  mockActionButton("审核通过", "approve-draft", draft.id),
                  mockActionButton("拒绝草稿", "reject-draft", draft.id),
                  mockActionButton("标记需要修改", "draft-needs-review", draft.id),
                  mockActionButton("编辑草稿 mock", "edit-draft", draft.id),
                  analysis ? mockActionButton("加入审核工作台", "approval-create-from-analysis", analysis.id) : ""
                ])}
              `,
              { danger: true }
            );
          })
          .join("")}
      </div>
    </section>
  `;
}
