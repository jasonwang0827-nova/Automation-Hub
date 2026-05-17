import { actionBar, mockActionButton } from "../components/actionButtons";
import { safetyBanner, twoColumn } from "../components/layout";
import { renderMutationFeedback } from "../components/mutationFeedback";
import { riskBadge } from "../components/riskBadge";
import { approvalBadge, statusBadge } from "../components/statusBadge";
import { renderTable } from "../components/tables";
import type { AutomationHubStore } from "../store/automationHubStore";
import { byId } from "../utils/collection";
import { getEnvironmentModeLabel } from "../config/environment";

function renderEmailRules(store: AutomationHubStore): string {
  return `
    <section class="panel">
      <h2>邮件监控规则</h2>
      <div class="stack-list">
        ${store
          .getEmailMonitorRules()
          .map((rule) => {
            const account = byId(store.getMailAccounts(), rule.mail_account_id);
            return `
              <div class="list-block">
                <div class="record-title">
                  <strong>${rule.rule_name}</strong>
                  ${riskBadge(rule.risk_level)}
                </div>
                <p class="muted">${account?.account_name ?? "未知邮箱"}</p>
                <div class="chips">${rule.match_terms.map((term) => statusBadge(term, rule.human_approval_required ? "danger" : "info")).join("")}</div>
                ${approvalBadge(rule.human_approval_required)}
              </div>
            `;
          })
          .join("")}
      </div>
    </section>
  `;
}

function renderRoutingPolicies(store: AutomationHubStore): string {
  const rows = store.getAgentRoutingPolicies().map((policy) => [
    `<strong>${policy.policy_name}</strong><br><small>${policy.id}</small>`,
    `${policy.task_type}<br><small>优先级：${policy.priority}</small>`,
    `<strong>${policy.preferred_agent_name}</strong><br><small>备用：${policy.fallback_agent_names.join(", ") || "无"}</small>`,
    `${policy.business_unit_id ?? "全局"}<br><small>${policy.client_id ?? "无客户限制"}</small>`,
    `${riskBadge(policy.risk_level_limit)}<br><small>高风险自动执行：${policy.allow_high_risk_auto_execute ? "允许" : "禁止"}</small>`,
    `${approvalBadge(policy.requires_human_approval)}<br>${statusBadge(policy.status, policy.status === "active" ? "success" : "neutral")}`,
    `<small>匹配逻辑：task_type、业务单元、客户、优先级和风险上限必须同时匹配。inactive policy 不参与路由。</small>`,
    actionBar([
      mockActionButton("启用 policy", "activate-policy", policy.id),
      mockActionButton("停用 policy", "deactivate-policy", policy.id),
      mockActionButton("切换人工审批", "toggle-policy-approval", policy.id),
      mockActionButton("调整风险上限 mock", "cycle-policy-risk-limit", policy.id),
      mockActionButton("查看 fallback agents", "view-policy-fallback", policy.id),
      mockActionButton("尝试开启高风险自动执行", "attempt-high-risk-auto-execute", policy.id)
    ])
  ]);

  return `
    <section class="panel">
      <h2>Agent 路由策略</h2>
      <p>这里只修改内存 mock policy。所有高风险自动执行仍然被安全规则阻止。</p>
      ${renderTable(["Policy", "任务类型", "Agent", "业务 / 客户", "风险", "审批 / 状态", "匹配说明", "操作"], rows)}
    </section>
  `;
}

function renderSafetyRules(): string {
  return `
    <section class="panel">
      <h2>安全规则</h2>
      <div class="stack-list">
        <div class="list-row"><span>禁止自动发送邮件</span>${statusBadge("强制", "danger")}</div>
        <div class="list-row"><span>高风险任务自动执行</span>${statusBadge("禁止", "danger")}</div>
        <div class="list-row"><span>价格 / 折扣 / 库存 / 付款 / 售后 / 投诉 / 法律风险</span>${statusBadge("人工审批", "danger")}</div>
        <div class="list-row"><span>inactive policy 参与路由</span>${statusBadge("不允许", "success")}</div>
      </div>
    </section>
  `;
}

function boolStatus(enabled: boolean): string {
  return enabled ? statusBadge("已启用", "warning") : statusBadge("已禁用", "danger");
}

function renderMockBoundaries(store: AutomationHubStore): string {
  const mode = store.getEnvironmentMode();
  const flags = store.getFeatureFlags();
  const boundary = store.getMockBoundaryStatus();
  const adapterRows = store.getAdapterModes().map((adapter) => [
    adapter.adapter_name,
    adapter.integration_type,
    adapter.mode,
    adapter.is_mock ? "Mock" : "Real",
    adapter.supports_dry_run ? "支持" : "不支持",
    adapter.real_writes_enabled ? statusBadge("允许真实写入", "danger") : statusBadge("真实写入禁用", "success")
  ]);
  const healthRows = store.getIntegrationHealth().map((item) => [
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
      <h2>Mock / Real API 边界</h2>
      <div class="stack-list">
        <div class="list-row"><span>当前模式</span>${statusBadge(getEnvironmentModeLabel(mode), mode === "mock" ? "info" : "warning")}</div>
        <div class="list-row"><span>Dry-run</span>${statusBadge("已预留，未接真实 API", "info")}</div>
        <div class="list-row"><span>真实邮件读取</span>${boolStatus(flags.enableRealEmailRead)}</div>
        <div class="list-row"><span>真实邮件发送</span>${boolStatus(flags.enableRealEmailSend)}</div>
        <div class="list-row"><span>真实 HubSpot 同步</span>${boolStatus(flags.enableRealHubSpotSync)}</div>
        <div class="list-row"><span>真实 OpenClaw 执行</span>${boolStatus(flags.enableRealOpenClawExecution)}</div>
        <div class="list-row"><span>真实社交 intake</span>${boolStatus(flags.enableRealSocialIntake)}</div>
        <div class="list-row"><span>数据库持久化</span>${boolStatus(flags.enableDatabasePersistence)}</div>
        <div class="list-row"><span>Mock adapters</span>${flags.enableMockAdapters ? statusBadge("已启用", "success") : statusBadge("已禁用", "danger")}</div>
        <div class="list-row"><span>Dry-run adapters</span>${flags.enableDryRunAdapters ? statusBadge("已启用", "success") : statusBadge("已禁用", "danger")}</div>
        <div class="list-row"><span>外部 API</span>${boundary.external_apis_disabled ? statusBadge("全部禁用", "success") : statusBadge("存在启用项", "danger")}</div>
        <div class="list-row"><span>HubSpot 写入</span>${boundary.hubspot_writes_blocked ? statusBadge("Mock blocked", "success") : statusBadge("未阻止", "danger")}</div>
        <div class="list-row"><span>OpenClaw 真实命令</span>${boundary.openclaw_real_execution_blocked ? statusBadge("已阻止", "success") : statusBadge("未阻止", "danger")}</div>
      </div>
      <h3>Adapter Modes</h3>
      ${renderTable(["Adapter", "类型", "模式", "实现", "Dry-run", "真实写入"], adapterRows)}
      <h3>Integration Health</h3>
      ${renderTable(["集成", "Provider", "模式", "状态", "读取", "写入", "原因"], healthRows)}
    </section>
  `;
}

export function renderSettingsRulesPage(store: AutomationHubStore): string {
  return `
    ${safetyBanner()}
    ${renderMutationFeedback(store.getPageFeedback("settings-rules"))}
    <section class="panel">
      <h2>页面职责</h2>
      <p>Settings / Rules 负责业务规则、routing policy 和安全规则。环境状态、factory 状态、feature flags 和 integration health 请在“系统健康”页面集中查看。</p>
    </section>
    ${renderRoutingPolicies(store)}
    ${twoColumn(renderEmailRules(store), renderSafetyRules())}
    ${renderMockBoundaries(store)}
  `;
}
