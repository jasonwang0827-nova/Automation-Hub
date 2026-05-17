import { renderMutationFeedback } from "../components/mutationFeedback";
import { statusBadge } from "../components/statusBadge";
import { renderTablePanel } from "../components/tables";
import { actionBar, mockActionButton } from "../components/actionButtons";
import type { AutomationHubStore } from "../store/automationHubStore";
import { byId } from "../utils/collection";

export function renderMailAccountsPage(store: AutomationHubStore): string {
  const rows = store.getMailAccountProfiles().map((account) => {
    const unit = byId(store.getBusinessUnits(), account.business_unit_id);
    const client = byId(store.getClients(), account.client_id);
    const latestLog = store
      .getMailFetchLogs()
      .filter((log) => log.account_id === account.id)
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    return [
      `<strong>${account.account_name}</strong><br><small>${account.email_address}</small>`,
      account.provider,
      `${account.owner_type}<br><small>${account.owner_id}</small>`,
      `${unit?.name ?? "未知"}<br><small>${client?.client_name ?? "无客户"}</small>`,
      `${account.read_only_enabled ? statusBadge("只读开启", "success") : statusBadge("只读关闭", "warning")}<br>${account.send_enabled ? statusBadge("发送开启", "danger") : statusBadge("发送关闭", "success")}<br>${account.real_send_enabled ? statusBadge("真实发送开启", "danger") : statusBadge("真实发送关闭", "success")}`,
      `${statusBadge(account.last_fetch_status, account.last_fetch_status === "failed" || account.last_fetch_status === "blocked" ? "danger" : "info")}<br><small>${account.last_fetch_at ?? "尚未抓取"}</small><br><small>${latestLog ? `保存 ${latestLog.saved_count} / 重复 ${latestLog.duplicate_count}` : "无 fetch log"}</small>`,
      `${statusBadge(account.status, account.status === "active" ? "success" : "warning")}<br><small>${account.sync_frequency_minutes} min</small>`,
      actionBar([
        mockActionButton("验证只读能力", "mail-validate-read-only", account.id),
        mockActionButton("只读抓取邮件", "mail-fetch-read-only", account.id),
        mockActionButton("查看 fetch logs", "mail-view-fetch-logs", account.id),
        mockActionButton("测试发送 blocked", "mail-send-attempt-blocked", account.id)
      ])
    ];
  });

  return `${renderMutationFeedback(store.getPageFeedback("mail-accounts"))}${renderTablePanel(
    "邮箱账号",
    "多邮箱账号是系统的一等 mock/read-only 记录；当前不允许发送邮件或自动回复。",
    ["账号", "服务商", "归属", "业务 / 客户", "权限", "最近抓取", "状态", "操作"],
    rows
  )}`;
}
