import { actionBar, mockActionButton } from "../components/actionButtons";
import { recordCard, statCard } from "../components/cards";
import { safetyBanner, twoColumn } from "../components/layout";
import { renderMutationFeedback } from "../components/mutationFeedback";
import { statusBadge } from "../components/statusBadge";
import { renderTable } from "../components/tables";
import type { AutomationHubStore } from "../store/automationHubStore";
import type { SystemHealthStatus } from "../types/domain";

function yesNoBadge(value: boolean, safeWhenFalse = true): string {
  if (value) return statusBadge("已启用", safeWhenFalse ? "danger" : "success");
  return statusBadge("已禁用", safeWhenFalse ? "success" : "neutral");
}

function renderModeSection(status: SystemHealthStatus): string {
  return `
    <section class="panel">
      <h2>当前模式</h2>
      <div class="stats-grid">
        ${statCard("Environment Mode", status.environment_mode === "mock" ? 1 : 0, status.environment_mode)}
        ${statCard("Repository Mode", status.repository_mode.database_persistence_enabled ? 1 : 0, status.repository_mode.mode)}
        ${statCard("真实操作", status.real_operations_enabled ? 1 : 0, status.real_operations_enabled ? "高风险：存在启用项" : "当前安全")}
      </div>
      <div class="stack-list">
        <div class="list-row"><span>Repository mock-backed</span>${statusBadge(status.repository_mode.is_mock_backed ? "是" : "否", status.repository_mode.is_mock_backed ? "success" : "danger")}</div>
        <div class="list-row"><span>数据库持久化</span>${yesNoBadge(status.database_persistence_enabled)}</div>
        <div class="list-row"><span>真实邮件发送</span>${yesNoBadge(status.email_send_enabled)}</div>
        <div class="list-row"><span>真实 HubSpot 同步</span>${yesNoBadge(status.hubspot_sync_enabled)}</div>
        <div class="list-row"><span>真实 OpenClaw 执行</span>${yesNoBadge(status.openclaw_execution_enabled)}</div>
      </div>
    </section>
  `;
}

function renderFeatureFlags(status: SystemHealthStatus): string {
  const rows = status.feature_flags.map((flag) => [
    flag.description,
    flag.flag_name,
    flag.category,
    flag.enabled ? statusBadge("已启用", flag.category === "real_integration" ? "danger" : "success") : statusBadge("已禁用", "success")
  ]);

  return `
    <section class="panel">
      <h2>Feature Flags</h2>
      ${renderTable(["功能", "Flag", "类型", "状态"], rows)}
    </section>
  `;
}

function renderIntegrationHealth(status: SystemHealthStatus): string {
  const rows = status.integration_health.map((item) => [
    item.integration_name,
    item.provider,
    item.mode,
    item.status,
    item.can_read ? statusBadge("可读 mock", "info") : statusBadge("读取禁用", "neutral"),
    item.can_write ? statusBadge("可写", "danger") : statusBadge("写入禁用", "success"),
    `<small>${item.reason}</small>`
  ]);

  return `
    <section class="panel">
      <h2>Integration Health</h2>
      ${renderTable(["集成", "Provider", "模式", "状态", "读取", "写入", "原因"], rows)}
    </section>
  `;
}

function renderAdapterModes(status: SystemHealthStatus): string {
  const rows = status.adapter_modes.map((adapter) => [
    adapter.adapter_name,
    adapter.integration_type,
    adapter.mode,
    adapter.is_mock ? statusBadge("Mock", "success") : statusBadge("Real", "danger"),
    adapter.supports_dry_run ? statusBadge("支持 dry-run", "info") : statusBadge("不支持", "warning"),
    adapter.real_writes_enabled ? statusBadge("真实写入开启", "danger") : statusBadge("真实写入关闭", "success")
  ]);

  return `
    <section class="panel">
      <h2>Adapter Factory 状态</h2>
      ${renderTable(["Adapter", "类型", "模式", "实现", "Dry-run", "写入"], rows)}
    </section>
  `;
}

function renderMockBoundary(status: SystemHealthStatus, store: AutomationHubStore): string {
  const disabledOps = store.getDisabledRealOperations();
  const mockBoundaries = store.getEnabledMockBoundaries();
  const boundary = status.mock_boundary_status;

  return `
    <section class="panel">
      <h2>Mock Boundary</h2>
      ${recordCard(`
        <div class="record-title">
          <strong>${status.real_operations_enabled ? "存在高风险配置" : "当前安全"}</strong>
          ${status.real_operations_enabled ? statusBadge("需要人工审批", "danger") : statusBadge("真实操作全部禁用", "success")}
        </div>
        <p>System Health 页面只审计环境状态，不触发真实外部操作。</p>
      `, { danger: status.real_operations_enabled })}
      <div class="stack-list">
        <div class="list-row"><span>外部 API</span>${boundary.external_apis_disabled ? statusBadge("Blocked", "success") : statusBadge("未阻止", "danger")}</div>
        <div class="list-row"><span>数据库写入</span>${boundary.database_writes_disabled ? statusBadge("Blocked", "success") : statusBadge("未阻止", "danger")}</div>
        <div class="list-row"><span>自动邮件发送</span>${boundary.automatic_email_sending_disabled ? statusBadge("Blocked", "success") : statusBadge("未阻止", "danger")}</div>
        <div class="list-row"><span>HubSpot 写入</span>${boundary.hubspot_writes_blocked ? statusBadge("Blocked", "success") : statusBadge("未阻止", "danger")}</div>
        <div class="list-row"><span>OpenClaw 真实执行</span>${boundary.openclaw_real_execution_blocked ? statusBadge("Blocked", "success") : statusBadge("未阻止", "danger")}</div>
        <div class="list-row"><span>Social APIs</span>${boundary.social_apis_disabled ? statusBadge("Blocked", "success") : statusBadge("未阻止", "danger")}</div>
      </div>
      <h3>Disabled Real Operations</h3>
      <div class="chips">${disabledOps.map((item) => statusBadge(item, "success")).join("")}</div>
      <h3>Enabled Mock / Dry-run Boundaries</h3>
      <div class="chips">${mockBoundaries.map((item) => statusBadge(item, "info")).join("")}</div>
    </section>
  `;
}

function renderOpenClawCliDryRunStatus(status: SystemHealthStatus): string {
  const cli = status.openclaw_cli_dry_run_status;

  return `
    <section class="panel">
      <h2>OpenClaw CLI Dry-run 状态</h2>
      ${recordCard(`
        <div class="record-title">
          <strong>真实 OpenClaw 执行仍然关闭</strong>
          ${statusBadge("当前仅允许 dry-run wrapper", "success")}
        </div>
        <p>不会发送邮件，不会写入 HubSpot，不会执行外部危险命令。</p>
      `)}
      <div class="stack-list">
        <div class="list-row"><span>Adapter mode</span>${statusBadge(cli.adapter_mode, "info")}</div>
        <div class="list-row"><span>Dry-run supported</span>${cli.dry_run_supported ? statusBadge("是", "success") : statusBadge("否", "danger")}</div>
        <div class="list-row"><span>Real execution</span>${cli.real_execution_enabled ? statusBadge("enabled", "danger") : statusBadge("disabled", "success")}</div>
        <div class="list-row"><span>Wrapper available</span>${cli.wrapper_available ? statusBadge("可用", "success") : statusBadge("不可用", "warning")}</div>
        <div class="list-row"><span>Last task id</span><code>${cli.last_task_id ?? "尚未运行"}</code></div>
        <div class="list-row"><span>Last agent</span><code>${cli.last_agent_name ?? "无"}</code></div>
        <div class="list-row"><span>Last task type</span><code>${cli.last_task_type ?? "无"}</code></div>
        <div class="list-row"><span>Last status</span>${statusBadge(cli.last_status ?? "not_run", cli.last_status === "blocked" || cli.last_status === "failed" ? "danger" : "info")}</div>
        <div class="list-row"><span>Last input file</span><code>${cli.last_input_file_path ?? "无"}</code></div>
        <div class="list-row"><span>Last output file</span><code>${cli.last_output_file_path ?? "无"}</code></div>
        <div class="list-row"><span>Safety check</span>${cli.last_safety_check?.passed ? statusBadge("通过", "success") : statusBadge(cli.last_safety_check ? "未通过" : "尚未运行", cli.last_safety_check ? "danger" : "info")}</div>
        <div class="list-row"><span>Blocked reason</span><code>${cli.last_blocked_reason ?? "无"}</code></div>
        <div class="list-row"><span>Error message</span><code>${cli.last_error_message ?? "无"}</code></div>
      </div>
    </section>
  `;
}

function renderMailReadOnlyStatus(store: AutomationHubStore, status: SystemHealthStatus): string {
  const latestFetch = store
    .getMailFetchLogs()
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

  return `
    <section class="panel">
      <h2>邮件 Read-only 边界</h2>
      ${recordCard(`
        <div class="record-title">
          <strong>邮件读取仅限 read-only</strong>
          ${status.email_send_enabled ? statusBadge("真实发送已启用", "danger") : statusBadge("真实发送 disabled", "success")}
        </div>
        <p>当前不会发送邮件，不会自动回复，不会让 OpenClaw 直接回复客户。</p>
      `, { danger: status.email_send_enabled })}
      <div class="stack-list">
        <div class="list-row"><span>Read-only enabled</span>${status.mail_read_only_enabled ? statusBadge("enabled", "success") : statusBadge("disabled", "warning")}</div>
        <div class="list-row"><span>真实邮件发送</span>${status.email_send_enabled ? statusBadge("enabled", "danger") : statusBadge("disabled", "success")}</div>
        <div class="list-row"><span>Active mail accounts</span><strong>${status.active_read_only_mail_account_count ?? store.getActiveReadOnlyMailAccounts().length}</strong></div>
        <div class="list-row"><span>Last fetch status</span>${statusBadge(status.last_mail_fetch_status ?? latestFetch?.fetch_status ?? "not_fetched", latestFetch?.fetch_status === "failed" || latestFetch?.fetch_status === "blocked" ? "danger" : "info")}</div>
        <div class="list-row"><span>Last fetch at</span><strong>${latestFetch?.created_at ?? "尚未抓取"}</strong></div>
      </div>
    </section>
  `;
}

function renderOpenClawArtifactSummary(store: AutomationHubStore): string {
  const summary = store.getArtifactRegistrySummary();
  const latest = summary.artifacts[0];
  const latestControlled = store
    .getActivityTimelineItems({ action: "openclaw_controlled_dry_run_completed" })
    .slice()
    .reverse()[0];
  const latestBlocked = store
    .getActivityTimelineItems({ action: "openclaw_controlled_dry_run_preflight_blocked" })
    .slice()
    .reverse()[0];

  return `
    <section class="panel">
      <h2>OpenClaw Dry-run Artifacts</h2>
      <div class="stack-list">
        <div class="list-row"><span>最近 artifact 数量</span><strong>${summary.artifacts.length}</strong></div>
        <div class="list-row"><span>Total count</span><strong>${summary.total_count}</strong></div>
        <div class="list-row"><span>最后更新时间</span><strong>${summary.last_updated_at ?? "尚未生成"}</strong></div>
        <div class="list-row"><span>最近 task_id</span><code>${latest?.task_id ?? "无"}</code></div>
        <div class="list-row"><span>最近 input path</span><code>${latest?.input_file_path ?? "无"}</code></div>
        <div class="list-row"><span>最近 output path</span><code>${latest?.output_file_path ?? "无"}</code></div>
        <div class="list-row"><span>最近 status</span>${statusBadge(latest?.status ?? "not_run", latest?.status === "blocked" || latest?.status === "failed" ? "danger" : "info")}</div>
        <div class="list-row"><span>Safety check</span>${latest?.safety_check_passed ? statusBadge("通过", "success") : statusBadge(latest ? "未通过" : "尚未运行", latest ? "danger" : "info")}</div>
        <div class="list-row"><span>清理策略</span>${statusBadge("保留最近 20 条", "info")}</div>
        <div class="list-row"><span>最近 controlled dry-run</span><strong>${latestControlled?.created_at ?? "尚未运行"}</strong></div>
        <div class="list-row"><span>最近 blocked reason</span><code>${latestBlocked?.reason ?? "无"}</code></div>
      </div>
    </section>
  `;
}

function renderOpenClawEnvironmentProfiles(store: AutomationHubStore): string {
  const rows = store.getOpenClawEnvironmentProfiles().map((profile) => [
    `<strong>${profile.profile_name}</strong><br><small>${profile.id}</small>`,
    profile.agent_name ?? "Automation Hub",
    `<code>${profile.workspace_path}</code>`,
    profile.command_name,
    statusBadge(profile.status, profile.status === "active" ? "success" : "warning"),
    profile.dry_run_enabled ? statusBadge("enabled", "info") : statusBadge("disabled", "neutral"),
    profile.real_execution_enabled ? statusBadge("enabled", "danger") : statusBadge("disabled", "success"),
    profile.safe_detection_only ? statusBadge("true", "success") : statusBadge("false", "danger"),
    `${profile.last_detection_status ?? "not_checked"}<br><small>${profile.last_detection_at ?? "无"}</small>`,
    `${profile.last_dry_run_status ?? "not_run"}<br><small>${profile.last_dry_run_at ?? "无"}</small>`,
    actionBar([
      mockActionButton("检测该 profile", "audit-openclaw-profile", profile.id),
      mockActionButton("查看最近 detection audit", "audit-openclaw-profile", profile.id),
      mockActionButton("查看最近 dry-run audit", "select-openclaw-profile", profile.id)
    ])
  ]);

  return `
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2>OpenClaw 环境档案</h2>
          <p>Profile 只保存 mock/dry-run 环境和检测摘要；真实 OpenClaw execution 始终 disabled。</p>
        </div>
        ${statusBadge(`${store.getActiveOpenClawEnvironmentProfiles().length} active`, "info")}
      </div>
      ${renderTable([
        "Profile",
        "Agent",
        "Workspace",
        "Command",
        "状态",
        "Dry-run",
        "Real execution",
        "Safe detection",
        "Last detection",
        "Last dry-run",
        "操作"
      ], rows)}
    </section>
  `;
}

function renderOpenClawCapabilityDetection(store: AutomationHubStore): string {
  const capability = store.getOpenClawCapabilityStatus();
  const lastAudit = store.getLastOpenClawCapabilityAudit();
  const nova = capability?.agents.find((agent) => agent.agent_name === "nova");
  const nina = capability?.agents.find((agent) => agent.agent_name === "nina");
  const workspaceRows =
    capability?.workspaces.map((workspace) => [
      `<code>${workspace.workspace_path}</code>`,
      workspace.exists ? statusBadge("存在", "success") : statusBadge("缺失", "warning"),
      workspace.readable ? statusBadge("可读", "success") : statusBadge("不可读", "warning"),
      workspace.is_directory ? statusBadge("目录", "success") : statusBadge("非目录", "warning"),
      workspace.config_detected ? statusBadge("检测到配置", "info") : statusBadge("未检测到配置", "neutral"),
      `<small>${workspace.notes}</small>`
    ]) ?? [];
  const agentRows =
    capability?.agents.map((agent) => [
      agent.agent_name,
      `<code>${agent.workspace_path}</code>`,
      statusBadge(agent.status, agent.status === "available" ? "success" : "warning"),
      agent.capabilities.join(", ") || "无",
      `<small>${agent.notes}</small>`
    ]) ?? [];

  return `
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2>OpenClaw CLI 能力检测</h2>
          <p>仅检测环境，不执行任务。真实 OpenClaw 执行仍然关闭，不会发送邮件，不会写入 HubSpot。</p>
        </div>
        ${statusBadge(capability?.overall_status ?? "not_checked", capability?.overall_status === "available" ? "success" : "info")}
      </div>
      ${actionBar([
        mockActionButton("运行 OpenClaw 能力检测", "audit-openclaw-capabilities", "openclaw-cli"),
        mockActionButton("写入 Activity Timeline", "audit-openclaw-capabilities", "openclaw-cli")
      ])}
      <div class="stack-list">
        <div class="list-row"><span>openclaw command</span>${capability?.cli.command_available ? statusBadge("存在", "success") : statusBadge(capability ? "不可用" : "尚未检测", capability ? "warning" : "info")}</div>
        <div class="list-row"><span>version output</span><code>${capability?.cli.version_output ?? "尚未检测"}</code></div>
        <div class="list-row"><span>safe detection only</span>${capability?.cli.safe_detection_only ?? true ? statusBadge("true", "success") : statusBadge("false", "danger")}</div>
        <div class="list-row"><span>real execution enabled</span>${capability?.cli.real_execution_enabled ? statusBadge("true", "danger") : statusBadge("false", "success")}</div>
        <div class="list-row"><span>Nova workspace</span>${nova ? statusBadge(nova.status === "available" ? "ok" : nova.status, nova.status === "available" ? "success" : "warning") : statusBadge("not checked", "info")}</div>
        <div class="list-row"><span>Nina workspace</span>${nina ? statusBadge(nina.status === "available" ? "ok" : nina.status, nina.status === "available" ? "success" : "warning") : statusBadge("not checked", "info")}</div>
        <div class="list-row"><span>最近检测时间</span><strong>${capability?.detected_at ?? lastAudit.audited_at ?? "尚未检测"}</strong></div>
        <div class="list-row"><span>error message</span><code>${capability?.cli.error_message ?? "无"}</code></div>
      </div>
      <h3>Workspace 路径</h3>
      ${workspaceRows.length ? renderTable(["路径", "存在", "可读", "类型", "配置", "备注"], workspaceRows) : "<p class=\"muted\">尚未运行能力检测。</p>"}
      <h3>Agent workspace 状态</h3>
      ${agentRows.length ? renderTable(["Agent", "Workspace", "状态", "Capabilities", "备注"], agentRows) : "<p class=\"muted\">尚未运行能力检测。</p>"}
    </section>
  `;
}

export function renderSystemHealthPage(store: AutomationHubStore): string {
  const status = store.getSystemHealthStatus();

  return `
    ${safetyBanner()}
    ${renderMutationFeedback(store.getPageFeedback("system-health"))}
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2>系统健康</h2>
          <p>集中审计 environment mode、feature flags、factory 状态、integration health 和 mock boundary。</p>
        </div>
        ${status.real_operations_enabled ? statusBadge("高风险配置", "danger") : statusBadge("当前安全", "success")}
      </div>
      ${actionBar([
        mockActionButton("运行系统健康检查", "audit-system-health", "system-health"),
        mockActionButton("写入 Activity Timeline", "audit-system-health", "system-health"),
        mockActionButton("查看 disabled real operations", "audit-system-health", "system-health")
      ])}
    </section>
    ${renderModeSection(status)}
    ${renderMailReadOnlyStatus(store, status)}
    ${renderOpenClawCliDryRunStatus(status)}
    ${renderOpenClawEnvironmentProfiles(store)}
    ${renderOpenClawCapabilityDetection(store)}
    ${renderOpenClawArtifactSummary(store)}
    ${twoColumn(renderFeatureFlags(status), renderMockBoundary(status, store))}
    ${renderIntegrationHealth(status)}
    ${renderAdapterModes(status)}
  `;
}
