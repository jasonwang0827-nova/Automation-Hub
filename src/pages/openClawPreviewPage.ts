import { actionBar, mockActionButton } from "../components/actionButtons";
import { renderJsonViewer } from "../components/jsonViewer";
import { safetyBanner, twoColumn } from "../components/layout";
import { renderMutationFeedback } from "../components/mutationFeedback";
import { riskBadge } from "../components/riskBadge";
import { approvalBadge, statusBadge } from "../components/statusBadge";
import { renderTable } from "../components/tables";
import type { AutomationHubStore } from "../store/automationHubStore";

function renderTaskList(store: AutomationHubStore): string {
  const selectedTaskId = store.getSelectedOpenClawPreviewTaskId() ?? store.getAutomationTasks()[0]?.id;
  const rows = store.getAutomationTasks().map((task) => {
    const agent = store.getAutomationAgents().find((item) => item.id === task.assigned_agent_id);
    const isSelected = task.id === selectedTaskId;
    return [
      `<strong>${task.id}</strong>${isSelected ? `<br><small>当前预览</small>` : ""}`,
      task.task_type,
      `${task.assigned_agent_id ?? "未分配"}<br><small>${agent?.agent_name ?? "无 agent"}</small>`,
      task.priority,
      riskBadge(task.risk_level),
      approvalBadge(task.human_approval_required),
      statusBadge(task.task_status, task.task_status === "failed" ? "danger" : "info"),
      actionBar([
        mockActionButton(isSelected ? "已选择" : "选择并生成预览", "select-openclaw-preview-task", task.id),
        mockActionButton("生成 dry-run result", "openclaw-dry-run-preview", task.id),
        mockActionButton("生成 CLI dry-run payload 文件", "openclaw-cli-write-payload", task.id),
        mockActionButton("运行 CLI dry-run wrapper", "openclaw-cli-run-wrapper", task.id),
        mockActionButton("运行 Controlled Dry-run", "openclaw-controlled-dry-run", task.id)
      ])
    ];
  });

  return `
    <section class="panel">
      <h2>Automation Task 列表</h2>
      ${renderTable(["Task ID", "类型", "Agent", "优先级", "风险", "审批", "状态", "操作"], rows)}
    </section>
  `;
}

function renderProfileSelection(store: AutomationHubStore): string {
  const selectedProfileId = store.getSelectedOpenClawProfileId() ?? store.getActiveOpenClawEnvironmentProfiles()[0]?.id;
  const rows = store.getOpenClawEnvironmentProfiles().map((profile) => [
    `<strong>${profile.profile_name}</strong>${profile.id === selectedProfileId ? "<br><small>当前 profile</small>" : ""}`,
    profile.agent_name ?? "Automation Hub",
    `<code>${profile.workspace_path}</code>`,
    statusBadge(profile.status, profile.status === "active" ? "success" : "warning"),
    profile.dry_run_enabled ? statusBadge("enabled", "info") : statusBadge("disabled", "neutral"),
    profile.real_execution_enabled ? statusBadge("enabled", "danger") : statusBadge("disabled", "success"),
    profile.safe_detection_only ? statusBadge("true", "success") : statusBadge("false", "danger"),
    actionBar([
      mockActionButton(profile.id === selectedProfileId ? "已选择" : "选择 profile", "select-openclaw-profile", profile.id),
      mockActionButton("检测 profile", "audit-openclaw-profile", profile.id)
    ])
  ]);

  return `
    <section class="panel">
      <h2>OpenClaw Environment Profile</h2>
      <p class="muted">选择 Nova Local、Nina Local 或 Automation Hub Local 后，Payload metadata 会带上 profile_id / profile_name / workspace。</p>
      ${renderTable(["Profile", "Agent", "Workspace", "状态", "Dry-run", "Real execution", "Safe detection", "操作"], rows)}
    </section>
  `;
}

function renderSafetySummary(store: AutomationHubStore, taskId: string): string {
  const selectedPreview = store.getSelectedOpenClawTaskPreview();
  const summary = selectedPreview.safetySummary ?? store.getOpenClawTaskPreview(taskId).safetySummary;

  return `
    <section class="panel">
      <h2>Safety Summary</h2>
      <div class="stack-list">
        <div class="list-row"><span>High-risk</span>${summary.high_risk ? statusBadge("是", "danger") : statusBadge("否", "success")}</div>
        <div class="list-row"><span>需要人工审批</span>${summary.human_approval_required ? statusBadge("是", "danger") : statusBadge("否", "success")}</div>
        <div class="list-row"><span>允许自动执行</span>${summary.auto_execute_allowed ? statusBadge("Mock 可执行", "info") : statusBadge("不允许", "danger")}</div>
        <div class="list-row"><span>真实 OpenClaw 执行</span>${summary.real_execution_disabled ? statusBadge("disabled", "success") : statusBadge("enabled", "danger")}</div>
        <div class="list-row"><span>Email send</span>${summary.email_send_disabled ? statusBadge("disabled", "success") : statusBadge("enabled", "danger")}</div>
        <div class="list-row"><span>HubSpot write</span>${summary.hubspot_write_disabled ? statusBadge("disabled", "success") : statusBadge("enabled", "danger")}</div>
        <div class="list-row"><span>Direct HubSpot update</span>${summary.hubspot_direct_update_blocked ? statusBadge("blocked", "success") : statusBadge("未阻止", "danger")}</div>
        <div class="list-row"><span>External command</span>${summary.external_command_blocked ? statusBadge("blocked", "success") : statusBadge("未阻止", "danger")}</div>
        <div class="list-row"><span>Adapter mode</span>${statusBadge(summary.adapter_mode, summary.adapter_mode === "real_disabled" ? "danger" : "info")}</div>
        <div class="list-row"><span>Dry-run adapter</span>${summary.dry_run_supported ? statusBadge(summary.dry_run_placeholder ? "placeholder" : "supported", "info") : statusBadge("不支持", "danger")}</div>
        <div class="list-row"><span>Payload validation</span>${selectedPreview.validation ? statusBadge("通过", "success") : statusBadge("失败", "danger")}</div>
      </div>
    </section>
  `;
}

function renderBoundaryNotice(): string {
  return `
    <section class="panel">
      <h2>Mock Boundary</h2>
      <div class="stack-list">
        <div class="list-row"><span>真实 OpenClaw</span>${statusBadge("不会执行", "success")}</div>
        <div class="list-row"><span>邮件发送</span>${statusBadge("不会发送", "success")}</div>
        <div class="list-row"><span>HubSpot 写入</span>${statusBadge("不会写入", "success")}</div>
        <div class="list-row"><span>Direct HubSpot update</span>${statusBadge("blocked", "success")}</div>
        <div class="list-row"><span>External command</span>${statusBadge("blocked", "success")}</div>
      </div>
    </section>
  `;
}

function renderCliDryRunStatus(store: AutomationHubStore): string {
  const result = store.getLastOpenClawCliDryRunResult();
  const profile = store.getSelectedOpenClawProfile();
  const taskId = store.getSelectedOpenClawPreviewTaskId() ?? store.getAutomationTasks()[0]?.id ?? "";
  const controlledSummary = store.getControlledDryRunSummary(taskId);

  return `
    <section class="panel">
      <h2>CLI Dry-run Adapter</h2>
      <div class="stack-list">
        <div class="list-row"><span>Profile</span><strong>${profile?.profile_name ?? "未选择"}</strong></div>
        <div class="list-row"><span>Workspace</span><code>${profile?.workspace_path ?? "无"}</code></div>
        <div class="list-row"><span>Adapter mode</span>${statusBadge(result?.adapter_mode ?? store.adapters.openClaw.getOpenClawAdapterMode(), "info")}</div>
        <div class="list-row"><span>Dry-run status</span>${statusBadge(result?.data?.status ?? result?.status ?? "等待运行", result?.blocked ? "danger" : "info")}</div>
        <div class="list-row"><span>Input JSON file</span><code>${result?.input_file_path ?? "尚未生成"}</code></div>
        <div class="list-row"><span>Output JSON file</span><code>${result?.output_file_path ?? "尚未生成"}</code></div>
        <div class="list-row"><span>Safety check</span>${result?.safety_check_passed ? statusBadge("通过", "success") : statusBadge(result ? "未通过" : "等待检查", result ? "danger" : "info")}</div>
        <div class="list-row"><span>Blocked reason</span><code>${result?.reason ?? result?.data?.blocked_reason ?? "无"}</code></div>
        <div class="list-row"><span>Error message</span><code>${result?.errorMessage ?? result?.data?.error_message ?? "无"}</code></div>
        <div class="list-row"><span>Controlled preflight / result</span>${statusBadge(controlledSummary.last_status, controlledSummary.last_status === "dry_run" ? "success" : controlledSummary.last_status === "blocked" ? "danger" : "info")}</div>
        <div class="list-row"><span>Controlled blocked reason</span><code>${controlledSummary.blocked_reason ?? "无"}</code></div>
        <div class="list-row"><span>Controlled artifact</span><code>${controlledSummary.latest_artifact_id ?? "尚未生成"}</code></div>
      </div>
    </section>
  `;
}

function renderRecentDryRunArtifacts(store: AutomationHubStore): string {
  const artifacts = store.getRecentDryRunArtifacts(5);
  const rows = artifacts.map((artifact) => [
    artifact.profile_id ?? "无",
    artifact.task_id,
    artifact.agent_name,
    statusBadge(artifact.status, artifact.status === "blocked" || artifact.status === "failed" ? "danger" : "info"),
    `<code>${artifact.input_file_path}</code>`,
    `<code>${artifact.output_file_path ?? "无"}</code>`,
    artifact.safety_check_passed ? statusBadge("通过", "success") : statusBadge("未通过", "danger"),
    `<small>${artifact.created_at}</small>`
  ]);

  return `
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2>最近 Dry-run 文件</h2>
          <p>只显示 dry-run artifact 路径和摘要，不读取 JSON 文件内容。</p>
        </div>
        ${actionBar([
          mockActionButton("查看最近记录", "select-openclaw-preview-task", store.getSelectedOpenClawPreviewTaskId() ?? store.getAutomationTasks()[0]?.id ?? "none"),
          mockActionButton("清理旧 dry-run 文件 mock/safe cleanup", "openclaw-artifact-cleanup", "cleanup")
        ])}
      </div>
      ${rows.length ? renderTable(["Profile", "Task", "Agent", "状态", "Input file", "Output file", "Safety", "Created"], rows) : "<p class=\"muted\">暂无 dry-run artifact。</p>"}
    </section>
  `;
}

export function renderOpenClawPreviewPage(store: AutomationHubStore): string {
  const selectedPreview = store.getSelectedOpenClawTaskPreview();
  const selectedTaskId = selectedPreview.selectedTask?.id;

  return `
    ${safetyBanner()}
    ${renderMutationFeedback(store.getPageFeedback("openclaw-preview"))}
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2>OpenClaw 任务预览</h2>
          <p>选择不同 Automation Task 后，动态查看对应的 Payload JSON、validation result、Dry-run Result JSON 和 Safety Summary。当前不会执行真实 OpenClaw。</p>
        </div>
        ${statusBadge("Mock / Dry-run only", "info")}
      </div>
    </section>
    ${renderProfileSelection(store)}
    ${renderTaskList(store)}
    ${
      selectedPreview.payload && selectedPreview.dryRunResult && selectedTaskId
        ? `
          ${twoColumn(renderSafetySummary(store, selectedTaskId!), renderBoundaryNotice())}
          ${renderCliDryRunStatus(store)}
          ${renderRecentDryRunArtifacts(store)}
          ${renderJsonViewer("Payload JSON", selectedPreview.payload, "使用 buildOpenClawTaskPayload(taskId) 生成")}
          ${renderJsonViewer("Dry-run Result JSON", selectedPreview.dryRunResult, "使用 buildDryRunOpenClawResult(taskId) / executeTaskDryRun(payload) 生成")}
          ${renderJsonViewer("CLI Dry-run Adapter Result", store.getLastOpenClawCliDryRunResult(), "显示 input/output 文件路径、adapter mode、dry-run status 和 safety check")}
          ${renderJsonViewer("Validation Result", { valid: selectedPreview.validation, safety: selectedPreview.payload.safety }, "Payload validation and safety block")}
        `
        : `<section class="panel"><h2>暂无任务</h2><p>当前没有 automation task 可预览。</p></section>`
    }
  `;
}
