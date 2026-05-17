import { mockActionButton } from "../components/actionButtons";
import { statCard } from "../components/cards";
import { statusBadge } from "../components/statusBadge";
import { renderTable } from "../components/tables";
import type { AutomationHubStore } from "../store/automationHubStore";
import type { ActivityTimelineItem } from "../types/domain";

function resultBadge(result?: ActivityTimelineItem["result"]): string {
  if (result === "blocked") return statusBadge("被阻止", "danger");
  if (result === "failed") return statusBadge("失败", "danger");
  if (result === "info") return statusBadge("信息", "info");
  return statusBadge("成功", "success");
}

function blockedByLabel(blockedBy?: ActivityTimelineItem["blockedBy"]): string {
  if (blockedBy === "safety") return "安全规则";
  if (blockedBy === "lifecycle") return "生命周期规则";
  if (blockedBy === "permission") return "权限规则";
  if (blockedBy === "mock_boundary") return "Mock 边界";
  return "无";
}

function filterButton(label: string, key: string, value: string): string {
  return `<button class="mock-button" data-action="timeline-filter" data-id="${key}:${value}">${label}</button>`;
}

function renderFilters(): string {
  return `
    <section class="panel">
      <h2>筛选区</h2>
      <div class="action-bar">
        ${filterButton("被阻止", "result", "blocked")}
        ${filterButton("成功", "result", "success")}
        ${filterButton("任务", "entity_type", "automation_task")}
        ${filterButton("线索", "entity_type", "lead")}
        ${filterButton("Policy", "entity_type", "agent_routing_policy")}
        ${filterButton("安全规则", "blockedBy", "safety")}
        ${filterButton("生命周期规则", "blockedBy", "lifecycle")}
        ${filterButton("权限规则", "blockedBy", "permission")}
        ${filterButton("Mock 边界", "blockedBy", "mock_boundary")}
        ${filterButton("高风险", "riskLevel", "high")}
        ${filterButton("需要人工审批", "requiresHumanApproval", "true")}
        ${filterButton("系统", "actor_type", "system")}
        ${filterButton("Agent nova", "agent_name", "nova")}
        ${filterButton("OpenClaw dry-run", "search", "openclaw_cli_dry_run")}
        ${filterButton("Dry-run blocked", "action", "openclaw_cli_dry_run_blocked")}
        ${filterButton("Dry-run failed", "action", "openclaw_cli_dry_run_failed")}
        ${filterButton("Dry-run success", "action", "openclaw_cli_dry_run_completed")}
        ${filterButton("搜索 HubSpot", "search", "HubSpot")}
        ${mockActionButton("清除筛选", "timeline-clear-filters", "all")}
      </div>
    </section>
  `;
}

export function renderActivityTimelinePage(store: AutomationHubStore): string {
  const summary = store.getActivityTimelineSummary();
  const rows = store.getActivityTimelineItems().map((event) => [
    `<small>${event.created_at}</small>`,
    `<strong>${event.action ?? event.event_type}</strong><br><small>${event.summary}</small>`,
    `${event.entity_type}<br><small>${event.entity_label ?? event.entity_id}</small>`,
    event.entity_id,
    resultBadge(event.result),
    event.reason ? `<span class="muted">${event.reason}</span>` : "<span class=\"muted\">无</span>",
    blockedByLabel(event.blockedBy),
    event.riskLevel ? statusBadge(event.riskLevel, event.riskLevel === "high" ? "danger" : "warning") : statusBadge("未标记", "neutral"),
    event.requiresHumanApproval ? statusBadge("需要人工审批", "danger") : statusBadge("否", "success"),
    `${event.actor_type}: ${event.actor_id}`,
    event.agent_name ?? "无",
    [
      event.policy_id ? `policy: ${event.policy_id}` : "",
      event.task_id ? `task: ${event.task_id}` : "",
      event.lead_id ? `lead: ${event.lead_id}` : "",
      event.customer_id ? `customer: ${event.customer_id}` : "",
      event.email_message_id ? `email: ${event.email_message_id}` : "",
      event.draft_id ? `draft: ${event.draft_id}` : "",
      event.sync_log_id ? `sync: ${event.sync_log_id}` : ""
    ]
      .filter(Boolean)
      .join("<br>") || "无",
    [
      event.metadata_json?.input_file_path ? `input: ${event.metadata_json.input_file_path}` : "",
      event.metadata_json?.output_file_path ? `output: ${event.metadata_json.output_file_path}` : "",
      event.metadata_json?.adapter_mode ? `adapter: ${event.metadata_json.adapter_mode}` : "",
      event.metadata_json?.dry_run !== undefined ? `dry_run: ${event.metadata_json.dry_run}` : "",
      event.metadata_json?.real_execution_enabled !== undefined
        ? `real_execution_enabled: ${event.metadata_json.real_execution_enabled}`
        : "",
      event.metadata_json?.safety_check_passed !== undefined ? `safety_check_passed: ${event.metadata_json.safety_check_passed}` : ""
    ]
      .filter(Boolean)
      .join("<br>") || "无"
  ]);

  return `
    <section class="stats-grid">
      ${statCard("总操作数", summary.total, "当前筛选范围")}
      ${statCard("成功数", summary.success_count, "success / allowed")}
      ${statCard("被阻止数", summary.blocked_count, "blocked")}
      ${statCard("失败数", summary.failed_count, "failed")}
      ${statCard("高风险数", summary.high_risk_count, "riskLevel=high")}
      ${statCard("需要人工审批数", summary.human_approval_count, "requiresHumanApproval=true")}
    </section>
    ${renderFilters()}
    <section class="panel">
      <h2>活动时间线审计</h2>
      <p>当前结果：${rows.length} 条。筛选状态仅保存在当前前端内存中。</p>
      ${renderTable(
        ["时间", "操作", "对象类型 / 标签", "对象 ID", "结果", "阻止原因", "blockedBy", "风险", "人工审批", "Actor", "Agent", "关联", "Dry-run metadata"],
        rows
      )}
    </section>
  `;
}
