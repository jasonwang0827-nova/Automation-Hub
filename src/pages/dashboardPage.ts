import { statCard } from "../components/cards";
import { safetyBanner, twoColumn } from "../components/layout";
import { statusBadge } from "../components/statusBadge";
import type { AutomationHubStore } from "../store/automationHubStore";
import type { SourcePlatform } from "../types/domain";
import { count } from "../utils/collection";
import { sensitiveRiskTerms } from "../utils/sensitiveRiskTerms";

function renderStats(store: AutomationHubStore): string {
  const emailMessages = store.getEmailMessages();
  const drafts = store.getAIReplyDrafts();
  const syncLogs = store.getHubSpotSyncLogs();
  const tasks = store.getAutomationTasks();
  const workspaceItems = store.getEmailApprovalWorkspaceItems();
  const handoffCards = store.getHubSpotManualHandoffCards();
  const manualSendSummary = store.getManualSendQueueSummary();
  const mailProfiles = store.getMailAccountProfiles();
  const emailLogs = store.getEmailIntakeProcessingLogs();
  const mappedEmailIds = new Set(emailLogs.filter((log) => log.status === "mapped").map((log) => log.email_message_id));
  const unprocessedEmails = emailMessages.filter((message) => message.direction === "inbound" && !mappedEmailIds.has(message.id));

  return `
    <div class="stats-grid">
      ${statCard("线索", store.getLeads().length, "多来源 intake 记录")}
      ${statCard("邮箱", mailProfiles.length, "Gmail、Outlook、Mock read-only 账号")}
      ${statCard("执行器", store.getAutomationAgents().length, "已注册 OpenClaw 执行器")}
      ${statCard("待处理任务", count(tasks, (item) => !["completed", "cancelled"].includes(item.task_status)), "未完成的 dispatcher 任务")}
      ${statCard("待审草稿", count(drafts, (item) => item.draft_status === "pending_review"), "所有草稿保持 pending_review")}
      ${statCard("待同步 HubSpot", count(syncLogs, (item) => item.sync_status === "pending" || item.sync_status === "queued"), "仅入队，不写真实 API")}
      ${statCard("高风险邮件", count(emailMessages, (item) => item.human_approval_required), "必须人工审批")}
      ${statCard("活动事件", store.getActivityTimeline().length, "审计时间线")}
      ${statCard("未处理邮件", unprocessedEmails.length, "尚未映射到 Lead Inbox")}
      ${statCard("已映射 Lead Inbox", mappedEmailIds.size, "Email Intake mapping")}
      ${statCard("Pending email_analysis", count(tasks, (item) => item.task_type === "email_analysis" && item.task_status === "pending"), "等待后续 mock routing")}
      ${statCard("Completed email analysis", store.getEmailAnalysisResults().length, "dry-run analysis results")}
      ${statCard("High-risk email drafts", count(drafts, (item) => item.risk_level === "high" && item.draft_status === "pending_review"), "必须人工审核")}
      ${statCard("Open follow-up", count(store.getFollowUpTasks(), (item) => item.task_status === "open" || item.task_status === "rescheduled"), "待处理跟进")}
      ${statCard("邮件审核待处理", count(workspaceItems, (item) => item.approval_status === "pending_review"), "Email Approval Workspace")}
      ${statCard("需要修改草稿", count(workspaceItems, (item) => item.approval_status === "needs_revision"), "人工要求修改")}
      ${statCard("可人工发送", count(workspaceItems, (item) => item.approval_status === "approved_for_manual_send"), "不是 sent，只能人工发送")}
      ${statCard("HubSpot 手工卡", count(handoffCards, (item) => item.status === "pending" || item.status === "copied"), "待人工录入 HubSpot")}
      ${statCard("HubSpot 已人工录入", count(handoffCards, (item) => item.status === "manually_entered"), "本地状态，不写 API")}
      ${statCard("准备人工发送", manualSendSummary.ready_count, "只允许复制/导出")}
      ${statCard("已人工发送标记", manualSendSummary.manually_sent_count, "本地确认，real_email_sent=false")}
      ${statCard("人工发送跳过", manualSendSummary.skipped_count, "本地状态")}
    </div>
  `;
}

function renderLeadSourceBreakdown(store: AutomationHubStore): string {
  const sources = store.getLeads().reduce<Partial<Record<SourcePlatform, number>>>((acc, lead) => {
    acc[lead.source_platform] = (acc[lead.source_platform] ?? 0) + 1;
    return acc;
  }, {});

  return `
    <section class="panel">
      <h2>线索来源</h2>
      <div class="stack-list">
        ${Object.entries(sources)
          .map(([source, total]) => `<div class="list-row"><span>${source}</span><strong>${total}</strong></div>`)
          .join("")}
      </div>
    </section>
  `;
}

function renderRiskPanel(): string {
  return `
    <section class="panel">
      <h2>审批规则</h2>
      <div class="chips">
        ${sensitiveRiskTerms.map((term) => statusBadge(term, "danger")).join("")}
      </div>
      <p class="muted">命中 pricing、discount、inventory、payment、refund、replacement、complaint 或 legal-risk 的内容都会进入人工审核。</p>
    </section>
  `;
}

function renderSystemHealthSummary(store: AutomationHubStore): string {
  const status = store.getSystemHealthStatus();
  const latestAudit = store.getLatestSystemHealthAuditSummary();
  const cli = status.openclaw_cli_dry_run_status;
  const capability = store.getOpenClawCapabilityStatus();
  const nova = capability?.agents.find((agent) => agent.agent_name === "nova");
  const nina = capability?.agents.find((agent) => agent.agent_name === "nina");
  const profiles = store.getOpenClawEnvironmentProfiles();
  const novaProfile = profiles.find((profile) => profile.agent_name === "nova");
  const ninaProfile = profiles.find((profile) => profile.agent_name === "nina");
  const latestProfileDetection = store
    .getOpenClawDetectionAuditRecords()
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const latestProfileDryRun = store
    .getOpenClawDryRunAuditRecords()
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const latestControlled =
    store
      .getActivityTimelineItems({ action: "openclaw_controlled_dry_run_completed" })
      .slice()
      .reverse()[0] ??
    store
      .getActivityTimelineItems({ action: "openclaw_controlled_dry_run_preflight_blocked" })
      .slice()
      .reverse()[0];
  const latestMailFetch = store
    .getMailFetchLogs()
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

  return `
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2>系统健康摘要</h2>
          <p>Dashboard 只显示环境安全摘要，完整审计请进入系统健康页面。</p>
        </div>
        ${status.real_operations_enabled ? statusBadge("高风险", "danger") : statusBadge("当前环境安全", "success")}
      </div>
      <div class="stack-list">
        <div class="list-row"><span>Environment Mode</span><strong>${status.environment_mode}</strong></div>
        <div class="list-row"><span>真实邮件发送</span>${status.email_send_enabled ? statusBadge("已启用", "danger") : statusBadge("disabled", "success")}</div>
        <div class="list-row"><span>邮箱账号数量</span><strong>${store.getMailAccountProfiles().length}</strong></div>
        <div class="list-row"><span>Active read-only 邮箱</span><strong>${store.getActiveReadOnlyMailAccounts().length}</strong></div>
        <div class="list-row"><span>最近邮件 fetch 时间</span><strong>${latestMailFetch?.created_at ?? "尚未抓取"}</strong></div>
        <div class="list-row"><span>最近读取邮件数量</span><strong>${latestMailFetch?.fetched_count ?? 0}</strong></div>
        <div class="list-row"><span>真实 HubSpot sync</span>${status.hubspot_sync_enabled ? statusBadge("已启用", "danger") : statusBadge("disabled", "success")}</div>
        <div class="list-row"><span>真实 OpenClaw 执行</span>${status.openclaw_execution_enabled ? statusBadge("已启用", "danger") : statusBadge("disabled", "success")}</div>
        <div class="list-row"><span>数据库持久化</span>${status.database_persistence_enabled ? statusBadge("已启用", "danger") : statusBadge("disabled", "success")}</div>
        <div class="list-row"><span>OpenClaw CLI dry-run</span>${cli.available ? statusBadge("available", "success") : statusBadge(cli.last_status ? "available" : "not run", "info")}</div>
        <div class="list-row"><span>最近 dry-run 状态</span>${statusBadge(cli.last_status ?? "not_run", cli.last_status === "blocked" || cli.last_status === "failed" ? "danger" : "info")}</div>
        <div class="list-row"><span>最近 safety check</span>${cli.last_safety_check?.passed ? statusBadge("通过", "success") : statusBadge(cli.last_safety_check ? "未通过" : "not_run", cli.last_safety_check ? "danger" : "info")}</div>
        <div class="list-row"><span>OpenClaw CLI 能力</span>${capability ? statusBadge(capability.cli.command_available ? "available" : "unavailable", capability.cli.command_available ? "success" : "warning") : statusBadge("not checked", "info")}</div>
        <div class="list-row"><span>Nova workspace</span>${nova ? statusBadge(nova.status === "available" ? "ok" : "missing", nova.status === "available" ? "success" : "warning") : statusBadge("not checked", "info")}</div>
        <div class="list-row"><span>Nina workspace</span>${nina ? statusBadge(nina.status === "available" ? "ok" : "missing", nina.status === "available" ? "success" : "warning") : statusBadge("not checked", "info")}</div>
        <div class="list-row"><span>最近 OpenClaw 能力检测</span><strong>${capability?.detected_at ?? "尚未检测"}</strong></div>
        <div class="list-row"><span>Active OpenClaw profiles</span><strong>${store.getActiveOpenClawEnvironmentProfiles().length}</strong></div>
        <div class="list-row"><span>Nova profile status</span>${statusBadge(novaProfile?.status ?? "missing", novaProfile?.status === "active" ? "success" : "warning")}</div>
        <div class="list-row"><span>Nina profile status</span>${statusBadge(ninaProfile?.status ?? "missing", ninaProfile?.status === "active" ? "success" : "warning")}</div>
        <div class="list-row"><span>最近 profile detection</span><strong>${latestProfileDetection?.created_at ?? "尚未检测"}</strong></div>
        <div class="list-row"><span>最近 profile dry-run</span><strong>${latestProfileDryRun?.created_at ?? "尚未运行"}</strong></div>
        <div class="list-row"><span>最近 controlled dry-run task</span><strong>${latestControlled?.task_id ?? latestControlled?.entity_id ?? "尚未运行"}</strong></div>
        <div class="list-row"><span>最近 controlled dry-run result</span>${statusBadge(latestControlled?.result ?? "not_run", latestControlled?.result === "blocked" || latestControlled?.result === "failed" ? "danger" : "info")}</div>
        <div class="list-row"><span>最近 controlled blocked reason</span><code>${latestControlled?.reason ?? "无"}</code></div>
        <div class="list-row"><span>最近一次 system_health_audit</span><strong>${latestAudit.audited_at ?? "尚未运行"}</strong></div>
        <div class="list-row"><span>最近 audit result</span>${statusBadge(latestAudit.result ?? "none", latestAudit.result === "blocked" ? "danger" : "info")}</div>
      </div>
    </section>
  `;
}

export function renderDashboardPage(store: AutomationHubStore): string {
  return `
    ${safetyBanner()}
    ${renderStats(store)}
    ${renderSystemHealthSummary(store)}
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2>Mock 流程</h2>
          <p>原始线索 -> 去重检查 -> AI 分析 -> 线索审核 -> 合格线索 -> HubSpot 同步队列 -> 跟进任务</p>
        </div>
      </div>
      <div class="flow">
        ${["原始线索", "去重检查", "AI 分析", "线索审核", "合格线索", "HubSpot 同步队列", "跟进任务"]
          .map((step) => `<div class="flow-step">${step}</div>`)
          .join("")}
      </div>
    </section>
    ${twoColumn(renderLeadSourceBreakdown(store), renderRiskPanel())}
  `;
}
