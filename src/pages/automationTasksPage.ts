import { actionBar, mockActionButton } from "../components/actionButtons";
import { renderMutationFeedback } from "../components/mutationFeedback";
import { riskBadge } from "../components/riskBadge";
import { approvalBadge, statusBadge } from "../components/statusBadge";
import { renderTablePanel } from "../components/tables";
import type { AutomationHubStore } from "../store/automationHubStore";
import { byId, empty } from "../utils/collection";

export function renderAutomationTasksPage(store: AutomationHubStore): string {
  const rows = store.getAutomationTasks().map((task) => {
    const agent = byId(store.getAutomationAgents(), task.assigned_agent_id);
    const policy = store
      .getAgentRoutingPolicies()
      .find((item) => item.status === "active" && item.task_type === task.task_type);
    const lastBlocked = [...store.getActivityTimeline()]
      .reverse()
      .find((item) => item.entity_type === "automation_task" && item.entity_id === task.id && item.result === "blocked");
    const controlledSummary = store.getControlledDryRunSummary(task.id);
    const emailAnalysis = store.getEmailAnalysisResults().find((analysis) => analysis.automation_task_id === task.id);
    const isEmailAnalysis = task.task_type === "email_analysis";
    return [
      `<strong>${task.task_type}</strong><br><small>${task.id}</small><br><small>${empty(task.source_account_id)}</small>`,
      `<strong>${agent?.agent_name ?? "人工队列"}</strong><br><small>策略：${policy?.preferred_agent_name ?? "无匹配策略"}</small>`,
      `${task.source_type}<br><small>${empty(task.source_account_id)}</small>`,
      `${statusBadge(task.priority, task.priority === "urgent" ? "danger" : task.priority === "high" ? "warning" : "info")}<br>${riskBadge(task.risk_level)}<br>${approvalBadge(task.human_approval_required)}`,
      policy
        ? `<span class="badge info">${policy.policy_name}</span><br><small>风险上限：${policy.risk_level_limit}</small><br><small>高风险自动执行：${policy.allow_high_risk_auto_execute ? "允许" : "禁止"}</small>`
        : "<span class=\"badge danger\">无 active policy</span>",
      `${
        task.result_json ? `<pre>${JSON.stringify(task.result_json, null, 2)}</pre>` : "<span class=\"muted\">暂无结果</span>"
      }<br><small>Controlled dry-run: ${controlledSummary.last_status}</small><br><small>Email analysis: ${emailAnalysis?.analysis_status ?? "未生成"}</small><br><small>${controlledSummary.blocked_reason ?? controlledSummary.error_message ?? "无阻止原因"}</small>`,
      lastBlocked?.reason ? `<span class="muted">${lastBlocked.reason}</span>` : "<span class=\"muted\">无</span>",
      `${statusBadge(task.task_status, task.task_status === "completed" ? "success" : task.task_status === "waiting_for_approval" ? "danger" : "warning")}${actionBar([
        mockActionButton("自动分配 Agent", "route-task", task.id),
        mockActionButton("Mock 执行任务", "execute-task-mock", task.id),
        mockActionButton("Mock 完成任务", "complete-task-mock", task.id),
        mockActionButton("Mock 失败任务", "task-failed", task.id),
        mockActionButton("分配给 Agent", "assign-task", task.id),
        mockActionButton("标记执行中", "task-running", task.id),
        mockActionButton("标记完成", "task-completed", task.id),
        mockActionButton("标记失败", "task-failed", task.id),
        mockActionButton("Controlled dry-run", "automation-task-controlled-dry-run", task.id),
        ...(isEmailAnalysis
          ? [
              mockActionButton("分配给 nova", "route-email-analysis-task", task.id),
              mockActionButton("运行 email analysis dry-run", "run-email-analysis-dry-run", task.id),
              mockActionButton("生成 analysis result", "generate-email-analysis-result", task.id),
              mockActionButton("生成 reply draft", "generate-email-reply-draft", task.id),
              mockActionButton("生成 follow-up task", "generate-email-follow-up", task.id)
            ]
          : [])
      ])}`
    ];
  });

  return `${renderMutationFeedback(store.getPageFeedback("automation-tasks"))}${renderTablePanel(
    "自动化任务",
    "任务根据 mock routing policy 分配。OpenClaw 仍然只返回 mock 结果，不能直接更新 HubSpot。",
    ["任务", "Agent / 策略目标", "来源", "优先级 / 风险 / 审批", "Routing Policy", "结果", "最近阻止原因", "状态 / 操作"],
    rows
  )}`;
}
