import { actionBar, mockActionButton } from "../components/actionButtons";
import { renderMutationFeedback } from "../components/mutationFeedback";
import { statusBadge } from "../components/statusBadge";
import { renderTablePanel } from "../components/tables";
import type { AutomationHubStore } from "../store/automationHubStore";
import { byId, empty } from "../utils/collection";

export function renderFollowUpTasksPage(store: AutomationHubStore): string {
  const rows = store.getFollowUpTasks().map((task) => {
    const lead = byId(store.getLeads(), task.lead_id);
    const customer = byId(store.getCustomers(), task.customer_id);
    const sourceAnalysis = store.getEmailAnalysisResults().find((analysis) => task.task_title.includes(analysis.category));
    return [
      `<strong>${task.task_title}</strong><br><small>${task.id}</small>`,
      `${lead?.lead_name ?? "无"}<br><small>${sourceAnalysis ? "来源 email_analysis" : "来源 mock workflow"}</small>`,
      customer?.customer_name ?? "无",
      empty(task.assigned_user_id),
      empty(task.due_at),
      `${statusBadge(task.task_status, "warning")}${actionBar([
        mockActionButton("完成跟进", "complete-follow-up", task.id),
        mockActionButton("重新安排", "reschedule-follow-up", task.id)
      ])}`
    ];
  });

  return `${renderMutationFeedback(store.getPageFeedback("follow-up-tasks"))}${renderTablePanel(
    "跟进任务",
    "合格线索进入同步准备后创建的人工跟进任务。",
    ["任务", "线索", "客户", "负责人", "截止时间", "状态"],
    rows
  )}`;
}
