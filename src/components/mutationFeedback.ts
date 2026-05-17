import type { MutationResult } from "../types/mutation";

export function renderMutationFeedback(result?: MutationResult<unknown>): string {
  if (!result) return "";

  if (result.status === "success") {
    return `
      <section class="feedback-banner success">
        <strong>最近操作结果：操作已完成</strong>
        ${result.timelineItem ? `<p>${result.timelineItem.summary}</p>` : ""}
      </section>
    `;
  }

  if (result.status === "blocked") {
    return `
      <section class="feedback-banner danger">
        <strong>最近操作结果：操作被阻止</strong>
        <p>${result.reason ?? "当前状态不允许该操作"}</p>
        ${result.requiresHumanApproval ? `<p>风险提示：需要人工审批。</p>` : ""}
      </section>
    `;
  }

  return `
    <section class="feedback-banner warning">
      <strong>最近操作结果：操作失败</strong>
      <p>${result.errorMessage ?? "未知错误"}</p>
    </section>
  `;
}
