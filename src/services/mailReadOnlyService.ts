import { featureFlags } from "../config/featureFlags";
import type { EmailAdapter, EmailFetchOptions } from "../adapters/types";
import type { AutomationHubRepository } from "../repositories/types";
import type { MailAccountProfile, MailFetchLog, MailMessageFetchResult } from "../types/domain";
import { mutationBlocked, mutationFailed, mutationSuccess, type MutationResult } from "../types/mutation";

function now(): string {
  return new Date().toISOString();
}

export function createMailReadOnlyService(repository: AutomationHubRepository, emailAdapter: EmailAdapter) {
  const addMailActivity = (
    action: string,
    account: MailAccountProfile | undefined,
    result: "success" | "blocked" | "failed",
    summary: string,
    metadata: Record<string, unknown> = {},
    reason?: string
  ) =>
    repository.addActivityTimelineItem({
      entity_type: "system",
      entity_id: account?.id ?? "mail-read-only",
      entity_label: account?.account_name ?? "Mail read-only boundary",
      event_type: action,
      actor_type: "system",
      actor_id: "mail-read-only-service",
      summary,
      action,
      result,
      reason,
      blockedBy: result === "blocked" ? "safety" : undefined,
      metadata_json: {
        account_id: account?.id,
        account_name: account?.account_name,
        provider: account?.provider,
        email_address: account?.email_address,
        read_only: true,
        send_enabled: false,
        real_send_enabled: false,
        ...metadata
      }
    });

  const validateMailReadOnlyPreflight = (accountId: string): MutationResult<MailAccountProfile> => {
    const account = repository.getMailAccountProfile(accountId);
    addMailActivity("mail_read_only_preflight_started", account, "success", `Read-only mail preflight started for ${accountId}.`);

    const block = (reason: string) => {
      const timeline = addMailActivity("mail_read_only_preflight_blocked", account, "blocked", reason, {}, reason).timelineItem;
      if (account) {
        repository.recordMailFetchLog({
          account_id: account.id,
          account_name: account.account_name,
          provider: account.provider,
          email_address: account.email_address,
          fetch_status: "blocked",
          fetched_count: 0,
          saved_count: 0,
          duplicate_count: 0,
          read_only: true,
          send_enabled: false,
          real_send_enabled: false,
          reason
        });
      }
      return mutationBlocked<MailAccountProfile>({
        reason,
        blockedBy: "safety",
        entity: account,
        timelineItem: timeline
      });
    };

    if (!account) return block("邮箱账号不存在，不能执行只读抓取");
    if (account.status !== "active") return block("邮箱账号不是 active，不能执行只读抓取");
    if (!account.read_only_enabled) return block("邮箱账号未启用 read-only，不能执行抓取");
    if (account.send_enabled || account.real_send_enabled) return block("邮箱账号存在发送能力标记，安全规则阻止抓取");
    if (featureFlags.enableRealEmailSend) return block("真实邮件发送 feature flag 已启用，当前阶段阻止邮箱操作");

    const adapterValidation = emailAdapter.validateReadOnlyCapability(accountId);
    if (!adapterValidation.ok) return block(adapterValidation.reason ?? "Email adapter read-only capability validation failed.");

    const timeline = addMailActivity("mail_read_only_preflight_passed", account, "success", `${account.account_name} read-only preflight passed.`)
      .timelineItem;
    return mutationSuccess(account, timeline);
  };

  const dedupeFetchedMessages = (accountId: string, messages: MailMessageFetchResult[]) => {
    const account = repository.getMailAccountProfile(accountId);
    const result = repository.dedupeEmailMessages(messages);
    addMailActivity("mail_fetch_deduped", account, result.status, `Mail dedupe completed for ${account?.account_name ?? accountId}.`, {
      fetched_count: messages.length,
      saved_count: result.entity?.saved_count ?? 0,
      duplicate_count: result.entity?.duplicate_count ?? 0
    });
    return result;
  };

  const saveFetchedMessages = (accountId: string, messages: MailMessageFetchResult[]) => repository.saveFetchedEmailMessages(accountId, messages);

  const fetchMailAccountReadOnly = (accountId: string, options: EmailFetchOptions = {}): MutationResult<MailFetchLog> => {
    const preflight = validateMailReadOnlyPreflight(accountId);
    const account = repository.getMailAccountProfile(accountId);
    if (!preflight.allowed || !account) {
      return mutationBlocked<MailFetchLog>({
        reason: preflight.reason ?? "Read-only preflight blocked.",
        blockedBy: preflight.blockedBy ?? "safety",
        timelineItem: preflight.timelineItem
      });
    }

    addMailActivity("mail_fetch_read_only_started", account, "success", `${account.account_name} read-only fetch started.`);
    const fetched = emailAdapter.fetchMessagesReadOnly(accountId, options);
    if (fetched.status !== "success") {
      const log = repository.recordMailFetchLog({
        account_id: account.id,
        account_name: account.account_name,
        provider: account.provider,
        email_address: account.email_address,
        fetch_status: fetched.status,
        fetched_count: fetched.fetched_count,
        saved_count: 0,
        duplicate_count: 0,
        read_only: true,
        send_enabled: false,
        real_send_enabled: false,
        reason: fetched.reason,
        error_message: fetched.errorMessage
      });
      return log;
    }

    const dedupe = dedupeFetchedMessages(accountId, fetched.messages);
    const saved = saveFetchedMessages(accountId, fetched.messages);
    if (!saved.allowed) {
      return repository.recordMailFetchLog({
        account_id: account.id,
        account_name: account.account_name,
        provider: account.provider,
        email_address: account.email_address,
        fetch_status: "failed",
        fetched_count: fetched.fetched_count,
        saved_count: 0,
        duplicate_count: dedupe.entity?.duplicate_count ?? 0,
        read_only: true,
        send_enabled: false,
        real_send_enabled: false,
        error_message: saved.errorMessage ?? saved.reason
      });
    }

    return repository.recordMailFetchLog({
      account_id: account.id,
      account_name: account.account_name,
      provider: account.provider,
      email_address: account.email_address,
      fetch_status: "success",
      fetched_count: fetched.fetched_count,
      saved_count: saved.entity?.length ?? 0,
      duplicate_count: dedupe.entity?.duplicate_count ?? 0,
      read_only: true,
      send_enabled: false,
      real_send_enabled: false,
      created_at: now()
    });
  };

  const fetchAllActiveReadOnlyMailAccounts = (): MutationResult<MailFetchLog[]> => {
    try {
      const logs = repository
        .getActiveReadOnlyMailAccounts()
        .map((account) => fetchMailAccountReadOnly(account.id))
        .filter((result): result is MutationResult<MailFetchLog> & { entity: MailFetchLog } => Boolean(result.entity))
        .map((result) => result.entity);
      const timeline = repository.addActivityTimelineItem({
        entity_type: "system",
        entity_id: "mail-read-only",
        event_type: "mail_fetch_read_only_completed",
        actor_type: "system",
        actor_id: "mail-read-only-service",
        summary: `Fetched ${logs.length} active read-only mail accounts.`,
        action: "mail_fetch_read_only_completed",
        result: "success",
        metadata_json: { fetched_account_count: logs.length, read_only: true, send_enabled: false, real_send_enabled: false }
      }).timelineItem;
      return mutationSuccess(logs, timeline);
    } catch (error) {
      return mutationFailed(error instanceof Error ? error.message : String(error));
    }
  };

  const attemptSendEmailBlocked = (accountId: string, payload: Record<string, unknown> = {}) => {
    const account = repository.getMailAccountProfile(accountId);
    const adapterResult = emailAdapter.attemptSendEmailBlocked({ ...payload, account_id: accountId });
    const timeline = repository.addActivityTimelineItem({
      entity_type: "system",
      entity_id: accountId,
      entity_label: account?.account_name ?? accountId,
      event_type: "mail_send_attempt_blocked",
      actor_type: "system",
      actor_id: "mail-read-only-service",
      summary: "邮件发送尝试被阻止：当前阶段只允许 read-only fetch。",
      action: "mail_send_attempt_blocked",
      result: "blocked",
      reason: adapterResult.reason,
      blockedBy: "safety",
      riskLevel: "high",
      requiresHumanApproval: true,
      metadata_json: {
        account_id: accountId,
        account_name: account?.account_name,
        provider: account?.provider,
        email_address: account?.email_address,
        read_only: true,
        send_enabled: false,
        real_send_enabled: false
      }
    }).timelineItem;
    return mutationBlocked({
      reason: adapterResult.reason,
      blockedBy: "safety",
      requiresHumanApproval: true,
      riskLevel: "high",
      entity: account,
      timelineItem: timeline
    });
  };

  const getMailFetchSummary = (accountId: string) => {
    const logs = repository.getMailFetchLogs().filter((log) => log.account_id === accountId);
    const latest = logs.slice().sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    return {
      account_id: accountId,
      total_fetches: logs.length,
      latest_fetch_status: latest?.fetch_status ?? "not_fetched",
      latest_fetch_at: latest?.created_at ?? null,
      latest_fetched_count: latest?.fetched_count ?? 0,
      latest_saved_count: latest?.saved_count ?? 0,
      latest_duplicate_count: latest?.duplicate_count ?? 0
    };
  };

  return {
    validateMailReadOnlyPreflight,
    fetchMailAccountReadOnly,
    fetchAllActiveReadOnlyMailAccounts,
    dedupeFetchedMessages,
    saveFetchedMessages,
    getMailFetchSummary,
    attemptSendEmailBlocked
  };
}
