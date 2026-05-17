import { mockData } from "../data/mockData";
import type {
  ActivityTimelineFilter,
  ActivityTimelineItem,
  ActivityTimelineSummary,
  AgentRoutingPolicy,
  AutomationHubData,
  EmailApprovalWorkspaceItem,
  EmailAnalysisResult,
  EmailMessage,
  EmailToLeadMappingResult,
  FollowUpTask,
  HubSpotManualHandoffCard,
  HubSpotSyncLog,
  IntegrationHealthItem,
  MailDedupeResult,
  MailMessageFetchResult,
  ManualEmailSendRecord,
  ManualHandoffCopyBlockType
} from "../types/domain";
import { mutationBlocked, mutationFailed, mutationSuccess, type MutationResult } from "../types/mutation";
import type {
  OpenClawDetectionAuditRecord,
  OpenClawDryRunAuditRecord,
  OpenClawEnvironmentProfileStatus,
  OpenClawTaskResult
} from "../types/openClawContract";
import type {
  ActivityTimelinePayload,
  AutomationHubRepository,
  CustomerCandidatePayload,
  EmailIntakeProcessingLogPayload,
  FollowUpTaskPayload,
  HighRiskItem,
  MailFetchLogPayload,
  ManualSendQueueSummary
} from "./types";
import { canTransitionDraft } from "../workflows/draftWorkflow";
import { canTransitionFollowUp } from "../workflows/followUpWorkflow";
import { canTransitionHubSpotSync } from "../workflows/hubSpotSyncWorkflow";
import { canTransitionLead, normalizeLeadState } from "../workflows/leadWorkflow";
import { canTransitionTask } from "../workflows/taskWorkflow";
import { getBlockedReason, type TransitionResult } from "../workflows/transitionGuard";

function cloneData(data: AutomationHubData): AutomationHubData {
  return structuredClone(data);
}

function now(): string {
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createActivity(payload: ActivityTimelinePayload): ActivityTimelineItem {
  return {
    id: payload.id ?? makeId("activity"),
    created_at: payload.created_at ?? now(),
    entity_type: payload.entity_type,
    entity_id: payload.entity_id,
    event_type: payload.event_type,
    actor_type: payload.actor_type,
    actor_id: payload.actor_id,
    summary: payload.summary,
    entity_label: payload.entity_label ?? payload.summary,
    action: payload.action ?? payload.event_type,
    result: payload.result ?? "success",
    reason: payload.reason,
    blockedBy: payload.blockedBy,
    riskLevel: payload.riskLevel,
    requiresHumanApproval: payload.requiresHumanApproval,
    agent_name: payload.agent_name,
    policy_id: payload.policy_id ?? (payload.entity_type === "agent_routing_policy" ? payload.entity_id : undefined),
    task_id: payload.task_id ?? (payload.entity_type === "automation_task" ? payload.entity_id : undefined),
    lead_id: payload.lead_id ?? (payload.entity_type === "lead" ? payload.entity_id : undefined),
    customer_id: payload.customer_id ?? (payload.entity_type === "customer" ? payload.entity_id : undefined),
    email_message_id: payload.email_message_id ?? (payload.entity_type === "email_message" ? payload.entity_id : undefined),
    draft_id: payload.draft_id ?? (payload.entity_type === "ai_draft" ? payload.entity_id : undefined),
    sync_log_id: payload.sync_log_id ?? (payload.entity_type === "hubspot_sync" ? payload.entity_id : undefined),
    metadata_json: payload.metadata_json
  };
}

export function createMockAutomationHubRepository(seed: AutomationHubData = mockData): AutomationHubRepository {
  const data = cloneData(seed);

  const addActivity = (payload: ActivityTimelinePayload): ActivityTimelineItem => {
    const item = createActivity(payload);
    data.activity_timeline.push(item);
    return item;
  };

  const addActivityTimelineItem = (payload: ActivityTimelinePayload): MutationResult<ActivityTimelineItem> => {
    const item = addActivity(payload);
    return mutationSuccess(item, item);
  };

  const blocked = <T>(
    entityType: ActivityTimelineItem["entity_type"],
    entityId: string,
    action: string,
    result: TransitionResult,
    entity?: T
  ): MutationResult<T> => {
    const timelineItem = addActivity({
      entity_type: entityType,
      entity_id: entityId,
      event_type: "transition_blocked",
      actor_type: "system",
      actor_id: "transition-guard",
      summary: getBlockedReason(result),
      action,
      result: "blocked",
      reason: getBlockedReason(result),
      blockedBy: result.blockedBy
    });
    return mutationBlocked({
      reason: getBlockedReason(result),
      blockedBy: result.blockedBy,
      requiresHumanApproval: result.requiresHumanApproval,
      riskLevel: result.riskLevel,
      entity,
      timelineItem
    });
  };

  const fail = <T>(error: unknown, entity?: T): MutationResult<T> =>
    mutationFailed(error instanceof Error ? error.message : String(error), entity);

  const findLead = (leadId: string) => {
    const lead = data.leads.find((item) => item.id === leadId);
    if (!lead) throw new Error(`Lead not found: ${leadId}`);
    return lead;
  };

  const findDraft = (draftId: string) => {
    const draft = data.ai_reply_drafts.find((item) => item.id === draftId);
    if (!draft) throw new Error(`Draft not found: ${draftId}`);
    return draft;
  };

  const findMailAccountProfile = (accountId: string) => {
    const profile = data.mail_account_profiles.find((item) => item.id === accountId);
    if (!profile) throw new Error(`Mail account profile not found: ${accountId}`);
    return profile;
  };

  const findEmailMessage = (emailMessageId: string) => {
    const message = data.email_messages.find((item) => item.id === emailMessageId);
    if (!message) throw new Error(`Email message not found: ${emailMessageId}`);
    return message;
  };

  const getSourcePlatformForAccount = (accountId: string) => {
    const profile = data.mail_account_profiles.find((item) => item.id === accountId);
    const legacy = data.mail_accounts.find((item) => item.id === accountId);
    return (profile?.provider ?? legacy?.provider ?? "gmail") as "gmail" | "outlook" | "imap";
  };

  const senderDomain = (email: string) => email.split("@")[1]?.toLowerCase() ?? "unknown";

  const createCustomerCandidate = (payload: CustomerCandidatePayload) => {
    const candidate = {
      ...payload,
      id: payload.id ?? makeId("candidate"),
      created_at: payload.created_at ?? now()
    };
    data.customer_candidates.push(candidate);
    const timelineItem = addActivity({
      entity_type: "email_message",
      entity_id: candidate.source_email_message_id,
      event_type: "customer_candidate_created",
      actor_type: "system",
      actor_id: "email-intake",
      summary: `Customer candidate created for ${candidate.email_address}.`,
      action: "customer_candidate_created",
      result: "success",
      email_message_id: candidate.source_email_message_id,
      metadata_json: {
        email_message_id: candidate.source_email_message_id,
        account_id: candidate.source_account_id,
        from_email: candidate.email_address,
        customer_candidate_id: candidate.id
      }
    });
    return mutationSuccess(candidate, timelineItem);
  };

  const findEmailAnalysis = (analysisId: string) => {
    const analysis = data.email_analysis_results.find((item) => item.id === analysisId);
    if (!analysis) throw new Error(`Email analysis result not found: ${analysisId}`);
    return analysis;
  };

  const findEmailApprovalWorkspaceItem = (itemId: string) => {
    const item = data.email_approval_workspace_items.find((workspaceItem) => workspaceItem.id === itemId);
    if (!item) throw new Error(`Email approval workspace item not found: ${itemId}`);
    return item;
  };

  const findHubSpotManualHandoffCard = (cardId: string) => {
    const card = data.hubspot_manual_handoff_cards.find((item) => item.id === cardId);
    if (!card) throw new Error(`HubSpot manual handoff card not found: ${cardId}`);
    return card;
  };

  const findManualEmailSendRecord = (recordId: string) => {
    const record = data.manual_email_send_records.find((item) => item.id === recordId);
    if (!record) throw new Error(`Manual email send record not found: ${recordId}`);
    return record;
  };

  const findCustomerCandidateForEmail = (emailMessageId: string) =>
    data.customer_candidates.find((candidate) => candidate.source_email_message_id === emailMessageId);

  const findFollowUpForAnalysis = (analysis: EmailAnalysisResult) =>
    data.follow_up_tasks.find((task) => {
      const leadId = analysis.lead_inbox_item_id
        ? data.lead_inbox.find((item) => item.id === analysis.lead_inbox_item_id)?.lead_id
        : null;
      return task.lead_id === leadId && task.task_title.includes("email analysis");
    });

  const buildHandoffCopyBlocks = (card: Omit<HubSpotManualHandoffCard, "copy_blocks">) => [
    {
      id: makeId("copy-contact"),
      block_type: "contact" as const,
      title: "Contact block",
      body: `Name: ${card.contact_name}\nEmail: ${card.contact_email}\nSource: ${card.source}\nRisk: ${card.risk_level}`,
      copied_at: null
    },
    {
      id: makeId("copy-company"),
      block_type: "company" as const,
      title: "Company block",
      body: `Company: ${card.company_name ?? "Unknown"}\nWebsite: ${card.website ?? "Unknown"}\nSource: ${card.source}`,
      copied_at: null
    },
    {
      id: makeId("copy-note"),
      block_type: "note" as const,
      title: "Note block",
      body: card.suggested_note,
      copied_at: null
    },
    {
      id: makeId("copy-task"),
      block_type: "task" as const,
      title: "Task block",
      body: `${card.suggested_task}\nFollow-up date: ${card.suggested_follow_up_date ?? "Manual scheduling required"}`,
      copied_at: null
    },
    {
      id: makeId("copy-deal"),
      block_type: "deal" as const,
      title: "Deal block",
      body: `Deal name: ${card.suggested_deal_name}\nRisk: ${card.risk_level}\nSource: ${card.source}`,
      copied_at: null
    }
  ];

  const buildManualEmailCopyBlocks = (record: Omit<ManualEmailSendRecord, "copy_blocks" | "export_blocks">) => [
    { id: makeId("email-copy-to"), block_type: "to" as const, title: "To", body: record.to_email, copied_at: null },
    { id: makeId("email-copy-cc"), block_type: "cc" as const, title: "CC", body: record.cc.join(", "), copied_at: null },
    { id: makeId("email-copy-subject"), block_type: "subject" as const, title: "Subject", body: record.subject, copied_at: null },
    { id: makeId("email-copy-body"), block_type: "body" as const, title: "Body", body: record.body, copied_at: null },
    {
      id: makeId("email-copy-full"),
      block_type: "full_draft" as const,
      title: "Full draft",
      body: `To: ${record.to_email}\nCC: ${record.cc.join(", ")}\nSubject: ${record.subject}\n\n${record.body}`,
      copied_at: null
    }
  ];

  const buildManualEmailExportBlocks = (record: Omit<ManualEmailSendRecord, "copy_blocks" | "export_blocks">) => [
    {
      id: makeId("email-export-text"),
      export_type: "plain_text" as const,
      file_name: `${record.id}.txt`,
      content: `To: ${record.to_email}\nCC: ${record.cc.join(", ")}\nSubject: ${record.subject}\n\n${record.body}`,
      exported_at: null
    },
    {
      id: makeId("email-export-md"),
      export_type: "markdown" as const,
      file_name: `${record.id}.md`,
      content: `# ${record.subject}\n\n**To:** ${record.to_email}\n\n**CC:** ${record.cc.join(", ")}\n\n${record.body}`,
      exported_at: null
    }
  ];

  const getLeadInboxItemForTask = (taskId: string) => {
    const task = data.automation_tasks.find((item) => item.id === taskId);
    if (!task) return undefined;
    return data.lead_inbox.find((item) => item.lead_id === task.lead_id);
  };

  const inferEmailAnalysisCategory = (message: EmailMessage): EmailAnalysisResult["category"] => {
    const text = `${message.subject} ${message.body_preview} ${message.risk_flags.join(" ")}`.toLowerCase();
    if (/(complaint|wrong item|missing item|refund|replacement)/.test(text)) return "complaint";
    if (/(po|purchase order|reorder)/.test(text)) return "order_signal";
    if (/(tracking|shipment|shipping)/.test(text)) return "shipping_issue";
    if (/(sample|product test|testing)/.test(text)) return "sample_follow_up";
    if (/(price|wholesale|quote|catalog)/.test(text)) return "sales_inquiry";
    return "general";
  };

  const followUpDaysForCategory = (category: EmailAnalysisResult["category"]) => {
    if (category === "complaint" || category === "order_signal") return 1;
    if (category === "shipping_issue") return 2;
    if (category === "sample_follow_up") return 7;
    return 3;
  };

  const getMessageFingerprint = (message: { provider_message_id?: string; message_id?: string; thread_id: string }) =>
    `${message.provider_message_id ?? message.message_id ?? ""}:${message.thread_id}`;

  const dedupeEmailMessages = (messages: MailMessageFetchResult[]): MutationResult<MailDedupeResult> => {
    try {
      const existingMessageIds = new Set(data.email_messages.map((message) => message.provider_message_id));
      const existingThreadIds = new Set(data.email_messages.map((message) => message.thread_id));
      const incomingFingerprints = new Set<string>();
      const unique_messages: MailMessageFetchResult[] = [];
      const duplicate_messages: MailMessageFetchResult[] = [];

      messages.forEach((message) => {
        const fingerprint = getMessageFingerprint(message);
        const duplicate =
          existingMessageIds.has(message.message_id) || existingThreadIds.has(message.thread_id) || incomingFingerprints.has(fingerprint);
        incomingFingerprints.add(fingerprint);
        if (duplicate) {
          duplicate_messages.push({ ...message, dedupe_status: "duplicate" });
        } else {
          unique_messages.push({ ...message, dedupe_status: "new" });
        }
      });

      const result = {
        unique_messages,
        duplicate_messages,
        duplicate_count: duplicate_messages.length,
        saved_count: unique_messages.length
      };
      const timelineItem = addActivity({
        entity_type: "system",
        entity_id: "mail-dedupe",
        event_type: "mail_fetch_deduped",
        actor_type: "system",
        actor_id: "mail-read-only-service",
        summary: `Mail dedupe completed: ${result.saved_count} new, ${result.duplicate_count} duplicate.`,
        action: "mail_fetch_deduped",
        result: "success",
        metadata_json: {
          fetched_count: messages.length,
          saved_count: result.saved_count,
          duplicate_count: result.duplicate_count,
          read_only: true,
          send_enabled: false,
          real_send_enabled: false
        }
      });
      return mutationSuccess(result, timelineItem);
    } catch (error) {
      return fail(error);
    }
  };

  const findTask = (taskId: string) => {
    const task = data.automation_tasks.find((item) => item.id === taskId);
    if (!task) throw new Error(`Task not found: ${taskId}`);
    return task;
  };

  const findRoutingPolicy = (policyId: string) => {
    const policy = data.agent_routing_policies.find((item) => item.id === policyId);
    if (!policy) throw new Error(`Agent routing policy not found: ${policyId}`);
    return policy;
  };

  const findFollowUpTask = (taskId: string) => {
    const task = data.follow_up_tasks.find((item) => item.id === taskId);
    if (!task) throw new Error(`Follow-up task not found: ${taskId}`);
    return task;
  };

  const findSyncLog = (syncLogId: string) => {
    const syncLog = data.hubspot_sync_logs.find((item) => item.id === syncLogId);
    if (!syncLog) throw new Error(`HubSpot sync log not found: ${syncLogId}`);
    return syncLog;
  };

  const findOpenClawProfile = (profileId: string) => {
    const profile = data.openclaw_environment_profiles.find((item) => item.id === profileId);
    if (!profile) throw new Error(`OpenClaw environment profile not found: ${profileId}`);
    return profile;
  };

  const matchesTimelineFilter = (item: ActivityTimelineItem, filter: ActivityTimelineFilter = {}) => {
    const search = filter.search?.trim().toLowerCase();
    if (filter.action && item.action !== filter.action && item.event_type !== filter.action) return false;
    if (filter.entity_type && item.entity_type !== filter.entity_type) return false;
    if (filter.result && item.result !== filter.result) return false;
    if (filter.blockedBy && item.blockedBy !== filter.blockedBy) return false;
    if (filter.riskLevel && item.riskLevel !== filter.riskLevel) return false;
    if (filter.requiresHumanApproval !== undefined && item.requiresHumanApproval !== filter.requiresHumanApproval) return false;
    if (filter.actor_type && item.actor_type !== filter.actor_type) return false;
    if (filter.agent_name && item.agent_name !== filter.agent_name) return false;
    if (filter.policy_id && item.policy_id !== filter.policy_id && item.entity_id !== filter.policy_id) return false;
    if (filter.task_id && item.task_id !== filter.task_id && item.entity_id !== filter.task_id) return false;
    if (filter.lead_id && item.lead_id !== filter.lead_id && item.entity_id !== filter.lead_id) return false;
    if (filter.customer_id && item.customer_id !== filter.customer_id && item.entity_id !== filter.customer_id) return false;
    if (filter.date_from && item.created_at < filter.date_from) return false;
    if (filter.date_to && item.created_at > filter.date_to) return false;
    if (search) {
      const haystack = [item.summary, item.event_type, item.action, item.reason, item.entity_label, item.entity_id, item.actor_id, item.agent_name]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  };

  const getActivityTimelineItems = (filter?: ActivityTimelineFilter) =>
    data.activity_timeline.filter((item) => matchesTimelineFilter(item, filter));

  const getActivityTimelineSummary = (filter?: ActivityTimelineFilter): ActivityTimelineSummary => {
    const items = getActivityTimelineItems(filter);
    const countBy = (key: "entity_type" | "blockedBy" | "actor_type") =>
      items.reduce<Record<string, number>>((acc, item) => {
        const value = item[key] ?? "none";
        acc[value] = (acc[value] ?? 0) + 1;
        return acc;
      }, {});

    return {
      total: items.length,
      success_count: items.filter((item) => item.result === "success" || item.result === "allowed").length,
      blocked_count: items.filter((item) => item.result === "blocked").length,
      failed_count: items.filter((item) => item.result === "failed").length,
      high_risk_count: items.filter((item) => item.riskLevel === "high").length,
      human_approval_count: items.filter((item) => item.requiresHumanApproval).length,
      by_entity_type: countBy("entity_type"),
      by_blockedBy: countBy("blockedBy"),
      by_actor_type: countBy("actor_type")
    };
  };

  const getQualifiedLeads = () =>
    data.leads.filter((lead) => lead.lead_status === "qualified" || lead.lead_status === "qualified_lead");

  const getPendingReviewDrafts = () => data.ai_reply_drafts.filter((draft) => draft.draft_status === "pending_review");

  const getBlockedTasks = () =>
    data.automation_tasks.filter(
      (task) =>
        task.task_status === "failed" ||
        data.activity_timeline.some(
          (item) => item.entity_type === "automation_task" && item.entity_id === task.id && item.result === "blocked"
        )
    );

  const getHighRiskItems = (): HighRiskItem[] => [
    ...data.leads
      .filter((item) => item.risk_level === "high" || item.human_approval_required)
      .map((item) => ({
        id: item.id,
        entity_type: "lead" as const,
        entity_label: item.lead_name,
        risk_level: item.risk_level,
        human_approval_required: item.human_approval_required,
        source_id: item.source_account_id ?? undefined
      })),
    ...data.email_messages
      .filter((item) => item.risk_level === "high" || item.human_approval_required)
      .map((item) => ({
        id: item.id,
        entity_type: "email_message" as const,
        entity_label: item.subject,
        risk_level: item.risk_level,
        human_approval_required: item.human_approval_required,
        source_id: item.mail_account_id
      })),
    ...data.ai_reply_drafts
      .filter((item) => item.risk_level === "high" || item.human_approval_required)
      .map((item) => ({
        id: item.id,
        entity_type: "ai_draft" as const,
        entity_label: item.subject,
        risk_level: item.risk_level,
        human_approval_required: item.human_approval_required,
        source_id: item.email_message_id
      })),
    ...data.automation_tasks
      .filter((item) => item.risk_level === "high" || item.human_approval_required)
      .map((item) => ({
        id: item.id,
        entity_type: "automation_task" as const,
        entity_label: item.task_type,
        risk_level: item.risk_level,
        human_approval_required: item.human_approval_required,
        source_id: item.source_account_id ?? undefined
      })),
    ...data.order_signals
      .filter((item) => item.risk_level === "high" || item.human_approval_required)
      .map((item) => ({
        id: item.id,
        entity_type: "order_signal" as const,
        entity_label: item.summary,
        risk_level: item.risk_level,
        human_approval_required: item.human_approval_required,
        source_id: item.email_message_id ?? item.lead_id ?? undefined
      })),
    ...data.hubspot_sync_logs
      .filter((item) => item.human_approval_required || item.sync_status === "mock_blocked")
      .map((item) => ({
        id: item.id,
        entity_type: "hubspot_sync" as const,
        entity_label: `${item.hubspot_object_type} ${item.operation}`,
        risk_level: item.human_approval_required ? ("high" as const) : ("medium" as const),
        human_approval_required: item.human_approval_required,
        source_id: item.lead_id ?? item.customer_id ?? undefined
      }))
  ];

  const getPendingHubSpotSyncItems = () =>
    data.hubspot_sync_logs.filter((item) => ["queued", "pending", "needs_approval", "ready"].includes(item.sync_status));

  const getOpenFollowUpTasks = () =>
    data.follow_up_tasks.filter((task) => task.task_status === "open" || task.task_status === "rescheduled" || task.task_status === "in_progress");

  const getReadyForManualSendItems = () =>
    data.email_approval_workspace_items.filter((item) => item.approval_status === "approved_for_manual_send" && item.risk_level !== "high");

  const getManualSendQueueSummary = (): ManualSendQueueSummary => ({
    total: data.manual_email_send_records.length,
    not_ready_count: data.manual_email_send_records.filter((record) => record.send_status === "not_ready").length,
    ready_count: data.manual_email_send_records.filter((record) => record.send_status === "ready_for_manual_send").length,
    copied_count: data.manual_email_send_records.filter((record) => record.send_status === "copied").length,
    exported_count: data.manual_email_send_records.filter((record) => record.send_status === "exported").length,
    manually_sent_count: data.manual_email_send_records.filter((record) => record.send_status === "manually_sent").length,
    skipped_count: data.manual_email_send_records.filter((record) => record.send_status === "skipped").length,
    blocked_count: data.manual_email_send_records.filter((record) => record.send_status === "blocked").length
  });

  const integrationHealth = (): IntegrationHealthItem[] => {
    const checkedAt = now();
    return [
      {
        id: "integration-gmail",
        integration_name: "Gmail",
        provider: "gmail",
        mode: "mock",
        status: "mock_only",
        can_read: true,
        can_write: false,
        reason: "Mock adapter only; real Gmail API is disabled.",
        last_checked_at: checkedAt
      },
      {
        id: "integration-outlook",
        integration_name: "Outlook",
        provider: "outlook",
        mode: "mock",
        status: "mock_only",
        can_read: true,
        can_write: false,
        reason: "Mock adapter only; real Outlook API is disabled.",
        last_checked_at: checkedAt
      },
      {
        id: "integration-imap",
        integration_name: "IMAP",
        provider: "imap",
        mode: "disabled",
        status: "disabled",
        can_read: false,
        can_write: false,
        reason: "Real IMAP sync is disabled in the mock phase.",
        last_checked_at: checkedAt
      },
      {
        id: "integration-hubspot",
        integration_name: "HubSpot",
        provider: "hubspot",
        mode: "dry_run",
        status: "blocked",
        can_read: false,
        can_write: false,
        reason: "HubSpot writes are blocked behind the mock sync queue.",
        last_checked_at: checkedAt
      },
      {
        id: "integration-openclaw",
        integration_name: "OpenClaw",
        provider: "openclaw",
        mode: "mock",
        status: "mock_only",
        can_read: true,
        can_write: false,
        reason: "OpenClaw execution is simulated and cannot run external commands.",
        last_checked_at: checkedAt
      },
      {
        id: "integration-social",
        integration_name: "Social Platforms",
        provider: "social",
        mode: "disabled",
        status: "disabled",
        can_read: false,
        can_write: false,
        reason: "WhatsApp, Instagram, Facebook, and Reddit APIs are disabled.",
        last_checked_at: checkedAt
      },
      {
        id: "integration-database",
        integration_name: "Database",
        provider: "database",
        mode: "mock",
        status: "mock_only",
        can_read: true,
        can_write: false,
        reason: "Repository uses in-memory mock data; real database writes are disabled.",
        last_checked_at: checkedAt
      }
    ];
  };

  const queueHubSpotSync = (leadId: string): MutationResult<HubSpotSyncLog> => {
    try {
      const lead = findLead(leadId);
      const transition = canTransitionLead(lead.lead_status, "synced_to_hubspot");
      if (!transition.allowed && normalizeLeadState(lead.lead_status) !== "qualified_lead") {
        return blocked("lead", lead.id, "queueHubSpotSync", transition);
      }

      const syncLog: HubSpotSyncLog = {
        id: makeId("sync"),
        lead_id: lead.id,
        customer_id: data.customers.find((customer) => customer.lead_id === lead.id)?.id ?? null,
        hubspot_object_type: "Contact",
        operation: "create",
        sync_status: "queued",
        payload_json: {
          lead_id: lead.id,
          email: lead.email,
          name: lead.lead_name,
          company: lead.company_name
        },
        response_json: null,
        human_approval_required: lead.human_approval_required,
        created_at: now(),
        synced_at: null
      };
      data.hubspot_sync_logs.push(syncLog);
      const timelineItem = addActivity({
        entity_type: "hubspot_sync",
        entity_id: syncLog.id,
        event_type: "hubspot_sync_queued",
        actor_type: "system",
        actor_id: "automation-hub",
        summary: `Lead ${lead.id} queued for mock HubSpot sync.`
      });
      return mutationSuccess(syncLog, timelineItem);
    } catch (error) {
      return fail(error);
    }
  };

  return {
    getBusinessUnits: () => data.business_units,
    getClients: () => data.clients,
    getLeads: () => data.leads,
    getCustomers: () => data.customers,
    getLeadInboxItems: () => data.lead_inbox,
    getLeadInbox: () => data.lead_inbox,
    getMailAccounts: () => data.mail_accounts,
    getMailAccountProfiles: () => data.mail_account_profiles,
    getMailAccountProfile: (accountId) => data.mail_account_profiles.find((account) => account.id === accountId),
    getActiveReadOnlyMailAccounts: () =>
      data.mail_account_profiles.filter(
        (account) => account.status === "active" && account.read_only_enabled && !account.send_enabled && !account.real_send_enabled
      ),
    getMailFetchLogs: () => data.mail_fetch_logs,
    getEmailMessagesByAccount: (accountId) => data.email_messages.filter((message) => message.mail_account_id === accountId),
    getEmailIntakeRules: () => data.email_intake_rules,
    getActiveEmailIntakeRules: () => data.email_intake_rules.filter((rule) => rule.status === "active"),
    getCustomerCandidates: () => data.customer_candidates,
    getEmailIntakeProcessingLogs: () => data.email_intake_processing_logs,
    getPendingEmailAnalysisTasks: () =>
      data.automation_tasks.filter((task) => task.task_type === "email_analysis" && task.task_status === "pending"),
    getEmailAnalysisResults: () => data.email_analysis_results,
    getEmailAnalysisResult: (analysisId) => data.email_analysis_results.find((analysis) => analysis.id === analysisId),
    getEmailApprovalWorkspaceItems: () => data.email_approval_workspace_items,
    getEmailApprovalWorkspaceItem: (itemId) => data.email_approval_workspace_items.find((item) => item.id === itemId),
    getHubSpotManualHandoffCards: () => data.hubspot_manual_handoff_cards,
    getManualEmailSendRecords: () => data.manual_email_send_records,
    getManualEmailSendRecord: (recordId) => data.manual_email_send_records.find((record) => record.id === recordId),
    getReadyForManualSendItems,
    getManualSendQueueSummary,
    getAutomationAgents: () => data.automation_agents,
    getAgentRoutingPolicies: () => data.agent_routing_policies,
    getOpenClawEnvironmentProfiles: () => data.openclaw_environment_profiles,
    getOpenClawEnvironmentProfile: (profileId) => data.openclaw_environment_profiles.find((profile) => profile.id === profileId),
    getActiveOpenClawEnvironmentProfiles: () => data.openclaw_environment_profiles.filter((profile) => profile.status === "active"),
    getOpenClawDetectionAuditRecords: () => data.openclaw_detection_audit_records,
    getOpenClawDryRunAuditRecords: () => data.openclaw_dry_run_audit_records,
    getAutomationTasks: () => data.automation_tasks,
    getEmailMessages: () => data.email_messages,
    getEmailMonitorRules: () => data.email_monitor_rules,
    getAIAnalysisResults: () => data.ai_analysis_results,
    getAIReplyDrafts: () => data.ai_reply_drafts,
    getFollowUpTasks: () => data.follow_up_tasks,
    getOrderSignals: () => data.order_signals,
    getHubSpotSyncLogs: () => data.hubspot_sync_logs,
    getActivityTimeline: () => data.activity_timeline,
    getActivityTimelineItems,
    getActivityTimelineSummary,
    getQualifiedLeads,
    getPendingReviewDrafts,
    getBlockedTasks,
    getHighRiskItems,
    getPendingHubSpotSyncItems,
    getOpenFollowUpTasks,
    getIntegrationHealth: integrationHealth,
    getMockBoundaryStatus: () => ({
      external_apis_disabled: true,
      database_writes_disabled: true,
      automatic_email_sending_disabled: true,
      hubspot_writes_blocked: true,
      openclaw_real_execution_blocked: true,
      social_apis_disabled: true
    }),
    getAdapterModes: () => [
      {
        adapter_name: "mockEmailAdapter",
        integration_type: "gmail",
        mode: "mock",
        is_mock: true,
        supports_dry_run: true,
        real_writes_enabled: false
      },
      {
        adapter_name: "mockHubSpotAdapter",
        integration_type: "hubspot",
        mode: "dry_run",
        is_mock: true,
        supports_dry_run: true,
        real_writes_enabled: false
      },
      {
        adapter_name: "mockOpenClawAdapter",
        integration_type: "openclaw",
        mode: "mock",
        is_mock: true,
        supports_dry_run: true,
        real_writes_enabled: false
      },
      {
        adapter_name: "mockAutomationHubRepository",
        integration_type: "database",
        mode: "mock",
        is_mock: true,
        supports_dry_run: true,
        real_writes_enabled: false
      }
    ],
    recordMailFetchLog: (payload: MailFetchLogPayload) => {
      try {
        const log = {
          ...payload,
          id: payload.id ?? makeId("mail-fetch-log"),
          created_at: payload.created_at ?? now()
        };
        data.mail_fetch_logs.push(log);
        const profile = data.mail_account_profiles.find((account) => account.id === log.account_id);
        if (profile) {
          profile.last_fetch_at = log.created_at;
          profile.last_fetch_status = log.fetch_status === "success" ? "fetched" : log.fetch_status;
          profile.updated_at = now();
        }
        const action =
          log.fetch_status === "success"
            ? "mail_fetch_read_only_completed"
            : log.fetch_status === "blocked"
              ? "mail_read_only_preflight_blocked"
              : "mail_fetch_read_only_failed";
        const timelineItem = addActivity({
          entity_type: "system",
          entity_id: log.account_id,
          entity_label: log.account_name,
          event_type: action,
          actor_type: "system",
          actor_id: "mail-read-only-service",
          summary: `${log.account_name} read-only fetch ${log.fetch_status}.`,
          action,
          result: log.fetch_status === "success" ? "success" : log.fetch_status,
          reason: log.reason,
          blockedBy: log.fetch_status === "blocked" ? "safety" : undefined,
          metadata_json: {
            account_id: log.account_id,
            account_name: log.account_name,
            provider: log.provider,
            email_address: log.email_address,
            fetched_count: log.fetched_count,
            saved_count: log.saved_count,
            duplicate_count: log.duplicate_count,
            read_only: true,
            send_enabled: false,
            real_send_enabled: false
          }
        });
        return mutationSuccess(log, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    dedupeEmailMessages,
    saveFetchedEmailMessages: (accountId, messages) => {
      try {
        const profile = findMailAccountProfile(accountId);
        const dedupe = dedupeEmailMessages(messages);
        if (!dedupe.entity) return mutationFailed("Mail dedupe failed before saving messages.");
        const savedMessages: EmailMessage[] = dedupe.entity.unique_messages.map((message) => ({
          id: makeId("email"),
          mail_account_id: accountId,
          business_unit_id: profile.business_unit_id,
          client_id: profile.client_id,
          thread_id: message.thread_id,
          provider_message_id: message.message_id,
          direction: "inbound",
          from_email: message.from_email,
          to_emails: message.to_emails,
          subject: message.subject,
          body_preview: message.body_preview,
          matched_lead_id: null,
          risk_level: message.risk_level,
          risk_flags: message.matched_keywords,
          human_approval_required: message.human_approval_required,
          sync_status: message.human_approval_required ? "needs_review" : "mock_imported",
          received_at: message.received_at
        }));
        data.email_messages.push(...savedMessages);
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: accountId,
          entity_label: profile.account_name,
          event_type: "mail_messages_saved",
          actor_type: "system",
          actor_id: "mail-read-only-service",
          summary: `${savedMessages.length} read-only email messages saved for ${profile.account_name}.`,
          action: "mail_messages_saved",
          result: "success",
          requiresHumanApproval: savedMessages.some((message) => message.human_approval_required),
          riskLevel: savedMessages.some((message) => message.risk_level === "high") ? "high" : "low",
          metadata_json: {
            account_id: accountId,
            account_name: profile.account_name,
            provider: profile.provider,
            email_address: profile.email_address,
            fetched_count: messages.length,
            saved_count: savedMessages.length,
            duplicate_count: dedupe.entity.duplicate_count,
            read_only: true,
            send_enabled: false,
            real_send_enabled: false
          }
        });
        return mutationSuccess(savedMessages, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    recordEmailIntakeProcessingLog: (payload: EmailIntakeProcessingLogPayload) => {
      try {
        const log = {
          ...payload,
          id: payload.id ?? makeId("email-intake-log"),
          created_at: payload.created_at ?? now()
        };
        data.email_intake_processing_logs.push(log);
        return mutationSuccess(log);
      } catch (error) {
        return fail(error);
      }
    },
    createCustomerCandidateFromEmail: (emailMessageId) => {
      try {
        const message = findEmailMessage(emailMessageId);
        const domain = senderDomain(message.from_email);
        const existing = data.customer_candidates.find((candidate) => candidate.source_email_message_id === emailMessageId);
        if (existing) return mutationSuccess(existing);
        return createCustomerCandidate({
          source_email_message_id: message.id,
          email_address: message.from_email,
          company_name: domain === "unknown" ? null : domain.split(".")[0],
          contact_name: message.from_email.split("@")[0] || "Unknown sender",
          sender_domain: domain,
          source_account_id: message.mail_account_id,
          source_platform: getSourcePlatformForAccount(message.mail_account_id),
          confidence_score: message.human_approval_required ? 0.72 : 0.84,
          lead_quality: message.risk_level === "high" ? "medium" : "high",
          duplicate_check_status: "pending",
          status: "new"
        });
      } catch (error) {
        return fail(error);
      }
    },
    createLeadInboxItemFromEmail: (emailMessageId, matchResult) => {
      try {
        const message = findEmailMessage(emailMessageId);
        const existingLog = data.email_intake_processing_logs.find(
          (log) => log.email_message_id === emailMessageId && log.lead_inbox_item_id
        );
        if (existingLog?.lead_inbox_item_id) {
          const existingItem = data.lead_inbox.find((item) => item.id === existingLog.lead_inbox_item_id);
          if (existingItem) return mutationSuccess(existingItem);
        }
        const lead = {
          id: makeId("lead-email"),
          business_unit_id: message.business_unit_id,
          client_id: message.client_id,
          lead_name: message.from_email.split("@")[0] || "Email sender",
          company_name: senderDomain(message.from_email).split(".")[0] ?? null,
          email: message.from_email,
          phone: null,
          source_type: "email" as const,
          source_platform: getSourcePlatformForAccount(message.mail_account_id),
          source_account_id: message.mail_account_id,
          created_by_type: "system" as const,
          created_by_id: "email-intake",
          import_batch_id: null,
          confidence_score: matchResult.matched ? 0.82 : 0.55,
          duplicate_check_status: "pending" as const,
          lead_status: matchResult.matched ? matchResult.matched_rule_id ? "raw_lead" as const : "raw" as const : "raw" as const,
          human_approval_required: matchResult.human_approval_required,
          risk_level: matchResult.risk_level,
          created_at: now(),
          updated_at: now()
        };
        data.leads.push(lead);
        message.matched_lead_id = lead.id;
        const inboxItem = {
          id: makeId("inbox-email"),
          lead_id: lead.id,
          inbox_status: matchResult.human_approval_required ? "needs_review" as const : "new" as const,
          assigned_user_id: matchResult.human_approval_required ? "mock-user" : null,
          assigned_agent_id: null,
          recommended_action: matchResult.human_approval_required
            ? "人工审核高风险邮件，再决定是否创建草稿或跟进"
            : "创建 email_analysis task 并进入线索审核",
          human_approval_required: matchResult.human_approval_required,
          created_at: now(),
          updated_at: now()
        };
        data.lead_inbox.push(inboxItem);
        const timelineItem = addActivity({
          entity_type: "lead",
          entity_id: lead.id,
          event_type: "lead_inbox_item_created_from_email",
          actor_type: "system",
          actor_id: "email-intake",
          summary: `Lead Inbox item created from email ${message.id}.`,
          action: "lead_inbox_item_created_from_email",
          result: "success",
          riskLevel: matchResult.risk_level,
          requiresHumanApproval: matchResult.human_approval_required,
          lead_id: lead.id,
          email_message_id: message.id,
          metadata_json: {
            email_message_id: message.id,
            account_id: message.mail_account_id,
            from_email: message.from_email,
            subject: message.subject,
            matched_rule_id: matchResult.matched_rule_id,
            matched_keywords: matchResult.matched_keywords,
            risk_level: matchResult.risk_level,
            human_approval_required: matchResult.human_approval_required,
            lead_inbox_item_id: inboxItem.id
          }
        });
        return mutationSuccess(inboxItem, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    createEmailAnalysisTaskFromEmail: (emailMessageId, leadInboxItemId) => {
      try {
        const message = findEmailMessage(emailMessageId);
        const inboxItem = data.lead_inbox.find((item) => item.id === leadInboxItemId);
        if (!inboxItem) throw new Error(`Lead Inbox item not found: ${leadInboxItemId}`);
        const task = {
          id: makeId("task-email-analysis"),
          task_type: "email_analysis" as const,
          task_status: "pending" as const,
          assigned_agent_id: null,
          source_type: "email",
          source_account_id: message.mail_account_id,
          customer_id: null,
          lead_id: inboxItem.lead_id,
          email_message_id: message.id,
          priority: message.risk_level === "high" ? "high" as const : "normal" as const,
          risk_level: message.risk_level,
          payload_json: {
            lead_inbox_item_id: leadInboxItemId,
            email_summary: message.body_preview,
            subject: message.subject,
            from_email: message.from_email,
            matched_keywords: message.risk_flags,
            no_auto_reply: true,
            no_email_send: true,
            no_hubspot_write: true
          },
          result_json: null,
          error_message: null,
          human_approval_required: message.human_approval_required,
          created_at: now(),
          started_at: null,
          completed_at: null
        };
        data.automation_tasks.push(task);
        const timelineItem = addActivity({
          entity_type: "automation_task",
          entity_id: task.id,
          event_type: "email_analysis_task_created",
          actor_type: "system",
          actor_id: "email-intake",
          summary: `email_analysis task created for email ${message.id}.`,
          action: "email_analysis_task_created",
          result: "success",
          riskLevel: task.risk_level,
          requiresHumanApproval: task.human_approval_required,
          task_id: task.id,
          lead_id: task.lead_id ?? undefined,
          email_message_id: message.id,
          metadata_json: {
            email_message_id: message.id,
            account_id: message.mail_account_id,
            from_email: message.from_email,
            subject: message.subject,
            matched_keywords: message.risk_flags,
            risk_level: task.risk_level,
            human_approval_required: task.human_approval_required,
            lead_inbox_item_id: leadInboxItemId,
            automation_task_id: task.id
          }
        });
        return mutationSuccess(task, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    processEmailMessageToLeadInbox: (emailMessageId): MutationResult<EmailToLeadMappingResult> => {
      const reason = "Use emailIntelligenceService.mapEmailToLeadInbox(emailMessageId) so rule matching is centralized in service.";
      const timelineItem = addActivity({
        entity_type: "email_message",
        entity_id: emailMessageId,
        event_type: "email_to_lead_mapping_blocked",
        actor_type: "system",
        actor_id: "repository-contract",
        summary: reason,
        action: "email_to_lead_mapping_blocked",
        result: "blocked",
        reason,
        blockedBy: "lifecycle",
        email_message_id: emailMessageId
      });
      return mutationBlocked({ reason, blockedBy: "lifecycle", timelineItem });
    },
    processFetchedEmailsToLeadInbox: (accountId): MutationResult<EmailToLeadMappingResult[]> => {
      const reason = "Use emailIntelligenceService.processReadOnlyFetchedEmails(accountId) so rule matching is centralized in service.";
      const timelineItem = addActivity({
        entity_type: "system",
        entity_id: accountId,
        event_type: "email_to_lead_mapping_blocked",
        actor_type: "system",
        actor_id: "repository-contract",
        summary: reason,
        action: "email_to_lead_mapping_blocked",
        result: "blocked",
        reason,
        blockedBy: "lifecycle",
        metadata_json: { account_id: accountId }
      });
      return mutationBlocked({ reason, blockedBy: "lifecycle", timelineItem });
    },
    routeEmailAnalysisTask: (taskId) => {
      try {
        const task = data.automation_tasks.find((item) => item.id === taskId);
        if (!task) throw new Error(`Task not found: ${taskId}`);
        const policy = data.agent_routing_policies.find(
          (item) => item.status === "active" && item.task_type === "email_analysis" && item.preferred_agent_name === "nova"
        );
        if (!policy) {
          const reason = "没有可用的 routing policy 处理 email_analysis";
          const timelineItem = addActivity({
            entity_type: "automation_task",
            entity_id: task.id,
            event_type: "email_analysis_task_routed",
            actor_type: "system",
            actor_id: "email-intelligence",
            summary: reason,
            action: "email_analysis_task_routed",
            result: "blocked",
            reason,
            blockedBy: "permission",
            task_id: task.id
          });
          return mutationBlocked({ reason, blockedBy: "permission", entity: task, timelineItem });
        }
        const nova = data.automation_agents.find((agent) => agent.agent_name === "nova" && agent.status === "online");
        if (!nova || !nova.capabilities.includes("email_analysis")) {
          const reason = "没有可用的 nova agent 处理 email_analysis";
          const timelineItem = addActivity({
            entity_type: "automation_task",
            entity_id: task.id,
            event_type: "email_analysis_task_routed",
            actor_type: "system",
            actor_id: "email-intelligence",
            summary: reason,
            action: "email_analysis_task_routed",
            result: "blocked",
            reason,
            blockedBy: "permission",
            task_id: task.id
          });
          return mutationBlocked({ reason, blockedBy: "permission", entity: task, timelineItem });
        }
        task.assigned_agent_id = nova.id;
        task.task_status = "assigned";
        const timelineItem = addActivity({
          entity_type: "automation_task",
          entity_id: task.id,
          event_type: "email_analysis_task_routed",
          actor_type: "system",
          actor_id: "email-intelligence",
          summary: `email_analysis task ${task.id} routed to nova.`,
          action: "email_analysis_task_routed",
          result: "success",
          agent_name: "nova",
          task_id: task.id,
          email_message_id: task.email_message_id ?? undefined,
          metadata_json: {
            email_message_id: task.email_message_id,
            automation_task_id: task.id,
            agent_name: "nova",
            risk_level: task.risk_level,
            human_approval_required: task.human_approval_required
          }
        });
        return mutationSuccess(task, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    runEmailAnalysisControlledDryRun: (taskId, profileId) => {
      try {
        const task = data.automation_tasks.find((item) => item.id === taskId);
        if (!task) throw new Error(`Task not found: ${taskId}`);
        const message = task.email_message_id ? findEmailMessage(task.email_message_id) : undefined;
        const result = {
          mock: true,
          dry_run: true,
          profile_id: profileId,
          task_id: task.id,
          agent_name: "nova",
          task_type: "email_analysis",
          status: "dry_run",
          summary: `Mock dry-run email analysis for ${message?.subject ?? task.id}.`,
          suggested_action: "Create pending review reply draft and follow-up task.",
          generated_draft: null,
          extracted_entities: {
            from_email: message?.from_email,
            subject: message?.subject,
            matched_keywords: message?.risk_flags ?? []
          },
          next_steps: ["create_analysis_result", "create_reply_draft", "create_follow_up"],
          requires_human_approval: true,
          risk_level: task.risk_level,
          blocked_reason: null,
          error_message: null,
          result_json: {
            email_subject: message?.subject,
            from_email: message?.from_email,
            body_preview: message?.body_preview,
            no_email_send: true,
            no_hubspot_write: true,
            real_openclaw_executed: false
          },
          completed_at: now()
        };
        task.result_json = result;
        task.task_status = "completed";
        task.completed_at = now();
        const timelineItem = addActivity({
          entity_type: "automation_task",
          entity_id: task.id,
          event_type: "email_analysis_dry_run_completed",
          actor_type: "system",
          actor_id: "email-intelligence",
          summary: `email_analysis dry-run completed for ${task.id}.`,
          action: "email_analysis_dry_run_completed",
          result: "success",
          agent_name: "nova",
          riskLevel: task.risk_level,
          requiresHumanApproval: task.human_approval_required,
          task_id: task.id,
          email_message_id: task.email_message_id ?? undefined,
          metadata_json: {
            email_message_id: task.email_message_id,
            automation_task_id: task.id,
            agent_name: "nova",
            profile_id: profileId,
            risk_level: task.risk_level,
            human_approval_required: task.human_approval_required
          }
        });
        return mutationSuccess(task, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    createEmailAnalysisResultFromTask: (taskId, openClawResult) => {
      try {
        const task = data.automation_tasks.find((item) => item.id === taskId);
        if (!task) throw new Error(`Task not found: ${taskId}`);
        if (!task.email_message_id) throw new Error(`Task ${taskId} is missing email_message_id`);
        const message = findEmailMessage(task.email_message_id);
        const inboxItem = getLeadInboxItemForTask(taskId);
        const category = inferEmailAnalysisCategory(message);
        const existing = data.email_analysis_results.find((analysis) => analysis.automation_task_id === taskId);
        if (existing) return mutationSuccess(existing);
        const analysis: EmailAnalysisResult = {
          id: makeId("email-analysis"),
          email_message_id: message.id,
          lead_inbox_item_id: inboxItem?.id ?? null,
          automation_task_id: task.id,
          agent_name: "nova",
          analysis_status: "dry_run_completed",
          summary: String(openClawResult.summary ?? `Mock analysis: ${message.subject}`),
          category,
          urgency: task.priority === "high" || task.risk_level === "high" ? "high" : "normal",
          detected_intent: category,
          suggested_action: message.human_approval_required ? "human_review" : "create_reply_draft",
          suggested_reply_language: "English",
          risk_level: task.risk_level,
          human_approval_required: true,
          openclaw_result_id: typeof openClawResult.task_id === "string" ? openClawResult.task_id : task.id,
          result_json: openClawResult,
          created_at: now(),
          updated_at: now()
        };
        data.email_analysis_results.push(analysis);
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: message.id,
          event_type: "email_analysis_result_created",
          actor_type: "system",
          actor_id: "email-intelligence",
          summary: `Email analysis result created for ${message.id}.`,
          action: "email_analysis_result_created",
          result: "success",
          agent_name: "nova",
          riskLevel: analysis.risk_level,
          requiresHumanApproval: analysis.human_approval_required,
          task_id: task.id,
          email_message_id: message.id,
          metadata_json: {
            email_message_id: message.id,
            lead_inbox_item_id: analysis.lead_inbox_item_id,
            automation_task_id: task.id,
            analysis_id: analysis.id,
            agent_name: "nova",
            risk_level: analysis.risk_level,
            human_approval_required: analysis.human_approval_required
          }
        });
        if (analysis.risk_level === "high") {
          addActivity({
            entity_type: "email_message",
            entity_id: message.id,
            event_type: "email_analysis_high_risk_requires_review",
            actor_type: "system",
            actor_id: "email-intelligence",
            summary: "High-risk email analysis requires human review.",
            action: "email_analysis_high_risk_requires_review",
            result: "success",
            riskLevel: "high",
            requiresHumanApproval: true,
            task_id: task.id,
            email_message_id: message.id,
            metadata_json: { analysis_id: analysis.id, automation_task_id: task.id }
          });
        }
        return mutationSuccess(analysis, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    createReplyDraftFromEmailAnalysis: (analysisId) => {
      try {
        const analysis = findEmailAnalysis(analysisId);
        const message = findEmailMessage(analysis.email_message_id);
        const existing = data.ai_reply_drafts.find((draft) => draft.email_message_id === message.id && draft.created_by_id === analysis.id);
        if (existing) return mutationSuccess(existing);
        const draft = {
          id: makeId("draft-email-analysis"),
          email_message_id: message.id,
          lead_id: data.lead_inbox.find((item) => item.id === analysis.lead_inbox_item_id)?.lead_id ?? null,
          draft_status: "pending_review" as const,
          subject: `Re: ${message.subject}`,
          body: `Suggested reply only. Please review before sending.\n\nThanks for your message about "${message.subject}". A team member will review the details and follow up with accurate information.`,
          risk_level: analysis.risk_level,
          risk_flags: message.risk_flags,
          human_approval_required: true,
          created_by_type: "system" as const,
          created_by_id: analysis.id,
          created_at: now()
        };
        data.ai_reply_drafts.push(draft);
        const timelineItem = addActivity({
          entity_type: "ai_draft",
          entity_id: draft.id,
          event_type: "email_reply_draft_created",
          actor_type: "system",
          actor_id: "email-intelligence",
          summary: `Pending review reply draft created from email analysis ${analysis.id}.`,
          action: "email_reply_draft_created",
          result: "success",
          riskLevel: draft.risk_level,
          requiresHumanApproval: true,
          draft_id: draft.id,
          email_message_id: message.id,
          metadata_json: {
            email_message_id: message.id,
            analysis_id: analysis.id,
            draft_id: draft.id,
            risk_level: draft.risk_level,
            human_approval_required: true,
            source: "email_analysis"
          }
        });
        return mutationSuccess(draft, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    createFollowUpTaskFromEmailAnalysis: (analysisId) => {
      try {
        const analysis = findEmailAnalysis(analysisId);
        const inboxItem = analysis.lead_inbox_item_id ? data.lead_inbox.find((item) => item.id === analysis.lead_inbox_item_id) : undefined;
        const days = followUpDaysForCategory(analysis.category);
        const due = new Date(Date.now() + days * 86400000).toISOString();
        const followUp = {
          id: makeId("follow-up-email-analysis"),
          lead_id: inboxItem?.lead_id ?? null,
          customer_id: null,
          assigned_user_id: analysis.human_approval_required ? "mock-user" : null,
          task_title: `${analysis.category} follow-up for email analysis`,
          task_status: "open" as const,
          due_at: due,
          created_at: now()
        };
        data.follow_up_tasks.push(followUp);
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: analysis.email_message_id,
          event_type: "email_follow_up_task_created",
          actor_type: "system",
          actor_id: "email-intelligence",
          summary: `Follow-up task created from email analysis ${analysis.id}.`,
          action: "email_follow_up_task_created",
          result: "success",
          riskLevel: analysis.risk_level,
          requiresHumanApproval: analysis.human_approval_required,
          lead_id: followUp.lead_id ?? undefined,
          email_message_id: analysis.email_message_id,
          metadata_json: {
            email_message_id: analysis.email_message_id,
            lead_inbox_item_id: analysis.lead_inbox_item_id,
            automation_task_id: analysis.automation_task_id,
            analysis_id: analysis.id,
            follow_up_task_id: followUp.id,
            risk_level: analysis.risk_level,
            human_approval_required: analysis.human_approval_required,
            due_in_days: days
          }
        });
        return mutationSuccess(followUp, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    createEmailApprovalWorkspaceItemFromAnalysis: (analysisId) => {
      try {
        const analysis = findEmailAnalysis(analysisId);
        const existing = data.email_approval_workspace_items.find((item) => item.email_analysis_result_id === analysis.id);
        if (existing) return mutationSuccess(existing);
        const draft = data.ai_reply_drafts.find((item) => item.created_by_id === analysis.id && item.email_message_id === analysis.email_message_id);
        const candidate = findCustomerCandidateForEmail(analysis.email_message_id);
        const followUp = findFollowUpForAnalysis(analysis);
        const item: EmailApprovalWorkspaceItem = {
          id: makeId("email-approval"),
          source_email_message_id: analysis.email_message_id,
          lead_inbox_item_id: analysis.lead_inbox_item_id,
          customer_candidate_id: candidate?.id ?? null,
          email_analysis_result_id: analysis.id,
          ai_reply_draft_id: draft?.id ?? null,
          follow_up_task_id: followUp?.id ?? null,
          risk_level: analysis.risk_level,
          human_approval_required: analysis.human_approval_required,
          approval_status: "pending_review",
          reviewer_notes: null,
          created_at: now(),
          updated_at: now()
        };
        data.email_approval_workspace_items.push(item);
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: analysis.email_message_id,
          event_type: "email_approval_workspace_item_created",
          actor_type: "system",
          actor_id: "email-approval-workspace",
          summary: `Email approval workspace item created for analysis ${analysis.id}.`,
          action: "email_approval_workspace_item_created",
          result: "success",
          riskLevel: item.risk_level,
          requiresHumanApproval: item.human_approval_required,
          email_message_id: item.source_email_message_id,
          draft_id: item.ai_reply_draft_id ?? undefined,
          metadata_json: {
            workspace_item_id: item.id,
            email_message_id: item.source_email_message_id,
            analysis_id: item.email_analysis_result_id,
            draft_id: item.ai_reply_draft_id,
            follow_up_task_id: item.follow_up_task_id,
            risk_level: item.risk_level,
            human_approval_required: item.human_approval_required,
            approval_status: item.approval_status
          }
        });
        return mutationSuccess(item, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    markDraftNeedsRevision: (workspaceItemId, reason) => {
      try {
        const item = findEmailApprovalWorkspaceItem(workspaceItemId);
        item.approval_status = "needs_revision";
        item.reviewer_notes = reason;
        item.updated_at = now();
        if (item.ai_reply_draft_id) {
          findDraft(item.ai_reply_draft_id).draft_status = "needs_revision";
        }
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: item.source_email_message_id,
          event_type: "email_approval_draft_revision_requested",
          actor_type: "human",
          actor_id: "mock-reviewer",
          summary: reason,
          action: "email_approval_draft_revision_requested",
          result: "success",
          reason,
          riskLevel: item.risk_level,
          requiresHumanApproval: item.human_approval_required,
          email_message_id: item.source_email_message_id,
          draft_id: item.ai_reply_draft_id ?? undefined,
          metadata_json: {
            workspace_item_id: item.id,
            email_message_id: item.source_email_message_id,
            analysis_id: item.email_analysis_result_id,
            draft_id: item.ai_reply_draft_id,
            follow_up_task_id: item.follow_up_task_id,
            risk_level: item.risk_level,
            human_approval_required: item.human_approval_required,
            approval_status: item.approval_status
          }
        });
        return mutationSuccess(item, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    approveDraftForManualSend: (workspaceItemId) => {
      try {
        const item = findEmailApprovalWorkspaceItem(workspaceItemId);
        const draft = item.ai_reply_draft_id ? findDraft(item.ai_reply_draft_id) : undefined;
        if (item.risk_level === "high" || draft?.risk_level === "high") {
          const reason = "高风险草稿不能直接批准为可人工发送，必须继续人工审核或要求修改。";
          const timelineItem = addActivity({
            entity_type: "email_message",
            entity_id: item.source_email_message_id,
            event_type: "email_approval_draft_approved_for_manual_send",
            actor_type: "system",
            actor_id: "safety-rules",
            summary: reason,
            action: "email_approval_draft_approved_for_manual_send",
            result: "blocked",
            reason,
            blockedBy: "safety",
            riskLevel: "high",
            requiresHumanApproval: true,
            email_message_id: item.source_email_message_id,
            draft_id: item.ai_reply_draft_id ?? undefined,
            metadata_json: {
              workspace_item_id: item.id,
              email_message_id: item.source_email_message_id,
              analysis_id: item.email_analysis_result_id,
              draft_id: item.ai_reply_draft_id,
              follow_up_task_id: item.follow_up_task_id,
              risk_level: item.risk_level,
              human_approval_required: item.human_approval_required,
              approval_status: item.approval_status
            }
          });
          return mutationBlocked({
            reason,
            blockedBy: "safety",
            requiresHumanApproval: true,
            riskLevel: "high",
            entity: item,
            timelineItem
          });
        }
        item.approval_status = "approved_for_manual_send";
        item.updated_at = now();
        if (draft) draft.draft_status = "approved_for_manual_send";
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: item.source_email_message_id,
          event_type: "email_approval_draft_approved_for_manual_send",
          actor_type: "human",
          actor_id: "mock-reviewer",
          summary: "Draft approved for manual send only. No email was sent.",
          action: "email_approval_draft_approved_for_manual_send",
          result: "success",
          riskLevel: item.risk_level,
          requiresHumanApproval: item.human_approval_required,
          email_message_id: item.source_email_message_id,
          draft_id: item.ai_reply_draft_id ?? undefined,
          metadata_json: {
            workspace_item_id: item.id,
            email_message_id: item.source_email_message_id,
            analysis_id: item.email_analysis_result_id,
            draft_id: item.ai_reply_draft_id,
            follow_up_task_id: item.follow_up_task_id,
            risk_level: item.risk_level,
            human_approval_required: item.human_approval_required,
            approval_status: item.approval_status,
            sent: false,
            hubspot_write: false
          }
        });
        return mutationSuccess(item, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    skipApprovalWorkspaceItem: (workspaceItemId, reason) => {
      try {
        const item = findEmailApprovalWorkspaceItem(workspaceItemId);
        item.approval_status = "skipped";
        item.reviewer_notes = reason;
        item.updated_at = now();
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: item.source_email_message_id,
          event_type: "email_approval_item_skipped",
          actor_type: "human",
          actor_id: "mock-reviewer",
          summary: reason,
          action: "email_approval_item_skipped",
          result: "success",
          reason,
          riskLevel: item.risk_level,
          requiresHumanApproval: item.human_approval_required,
          email_message_id: item.source_email_message_id,
          metadata_json: {
            workspace_item_id: item.id,
            email_message_id: item.source_email_message_id,
            analysis_id: item.email_analysis_result_id,
            draft_id: item.ai_reply_draft_id,
            follow_up_task_id: item.follow_up_task_id,
            risk_level: item.risk_level,
            human_approval_required: item.human_approval_required,
            approval_status: item.approval_status
          }
        });
        return mutationSuccess(item, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    addReviewerNotes: (workspaceItemId, notes) => {
      try {
        const item = findEmailApprovalWorkspaceItem(workspaceItemId);
        item.reviewer_notes = notes;
        item.updated_at = now();
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: item.source_email_message_id,
          event_type: "email_approval_reviewer_notes_added",
          actor_type: "human",
          actor_id: "mock-reviewer",
          summary: notes,
          action: "email_approval_reviewer_notes_added",
          result: "success",
          riskLevel: item.risk_level,
          requiresHumanApproval: item.human_approval_required,
          email_message_id: item.source_email_message_id,
          metadata_json: {
            workspace_item_id: item.id,
            email_message_id: item.source_email_message_id,
            analysis_id: item.email_analysis_result_id,
            draft_id: item.ai_reply_draft_id,
            follow_up_task_id: item.follow_up_task_id,
            risk_level: item.risk_level,
            human_approval_required: item.human_approval_required,
            approval_status: item.approval_status
          }
        });
        return mutationSuccess(item, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    createHubSpotManualHandoffCard: (workspaceItemId) => {
      try {
        const item = findEmailApprovalWorkspaceItem(workspaceItemId);
        const existing = data.hubspot_manual_handoff_cards.find((card) => card.workspace_item_id === item.id);
        if (existing) return mutationSuccess(existing);
        const message = findEmailMessage(item.source_email_message_id);
        const analysis = findEmailAnalysis(item.email_analysis_result_id);
        const candidate = item.customer_candidate_id
          ? data.customer_candidates.find((entry) => entry.id === item.customer_candidate_id)
          : findCustomerCandidateForEmail(message.id);
        const followUp = item.follow_up_task_id ? data.follow_up_tasks.find((entry) => entry.id === item.follow_up_task_id) : undefined;
        const contactName = candidate?.contact_name ?? message.from_email.split("@")[0];
        const companyName = candidate?.company_name ?? candidate?.sender_domain ?? senderDomain(message.from_email);
        const baseCard: Omit<HubSpotManualHandoffCard, "copy_blocks"> = {
          id: makeId("hubspot-handoff"),
          workspace_item_id: item.id,
          contact_name: contactName,
          contact_email: candidate?.email_address ?? message.from_email,
          company_name: companyName,
          website: companyName ? `https://${companyName.toLowerCase().replace(/[^a-z0-9.-]/g, "")}` : null,
          source: `Automation Hub manual handoff from ${getSourcePlatformForAccount(message.mail_account_id)}`,
          lead_summary: analysis.summary,
          suggested_note: `Source email: ${message.subject}\nFrom: ${message.from_email}\nSummary: ${analysis.summary}\nRisk: ${analysis.risk_level}\nManual review required: ${analysis.human_approval_required}`,
          suggested_task: followUp?.task_title ?? `Manual follow-up for ${message.subject}`,
          suggested_deal_name: `${companyName ?? contactName} - Manual HubSpot Lead`,
          suggested_follow_up_date: followUp?.due_at ?? null,
          risk_level: item.risk_level,
          status: "pending",
          manually_entered_at: null,
          created_at: now()
        };
        const card: HubSpotManualHandoffCard = {
          ...baseCard,
          copy_blocks: buildHandoffCopyBlocks(baseCard)
        };
        data.hubspot_manual_handoff_cards.push(card);
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: item.source_email_message_id,
          event_type: "hubspot_manual_handoff_card_created",
          actor_type: "system",
          actor_id: "email-approval-workspace",
          summary: `HubSpot manual handoff card created for workspace item ${item.id}.`,
          action: "hubspot_manual_handoff_card_created",
          result: "success",
          riskLevel: item.risk_level,
          requiresHumanApproval: item.human_approval_required,
          email_message_id: item.source_email_message_id,
          draft_id: item.ai_reply_draft_id ?? undefined,
          metadata_json: {
            workspace_item_id: item.id,
            email_message_id: item.source_email_message_id,
            analysis_id: item.email_analysis_result_id,
            draft_id: item.ai_reply_draft_id,
            follow_up_task_id: item.follow_up_task_id,
            handoff_card_id: card.id,
            risk_level: item.risk_level,
            human_approval_required: item.human_approval_required,
            approval_status: item.approval_status,
            handoff_status: card.status,
            hubspot_api_called: false
          }
        });
        return mutationSuccess(card, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    markHubSpotHandoffCopied: (cardId) => {
      try {
        const card = findHubSpotManualHandoffCard(cardId);
        card.status = "copied";
        const timelineItem = addActivity({
          entity_type: "system",
          entity_id: card.id,
          event_type: "hubspot_manual_handoff_card_copied",
          actor_type: "human",
          actor_id: "mock-reviewer",
          summary: `HubSpot manual handoff card ${card.id} copied locally.`,
          action: "hubspot_manual_handoff_card_copied",
          result: "success",
          riskLevel: card.risk_level,
          requiresHumanApproval: card.risk_level === "high",
          metadata_json: {
            workspace_item_id: card.workspace_item_id,
            handoff_card_id: card.id,
            risk_level: card.risk_level,
            handoff_status: card.status,
            hubspot_api_called: false
          }
        });
        return mutationSuccess(card, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    markHubSpotHandoffCopyBlockCopied: (cardId, blockType) => {
      try {
        const card = findHubSpotManualHandoffCard(cardId);
        const block = card.copy_blocks.find((item) => item.block_type === blockType);
        if (!block) throw new Error(`Copy block not found: ${blockType}`);
        block.copied_at = now();
        card.status = "copied";
        const actionByType: Record<ManualHandoffCopyBlockType, string> = {
          contact: "hubspot_manual_handoff_contact_copied",
          company: "hubspot_manual_handoff_company_copied",
          note: "hubspot_manual_handoff_note_copied",
          task: "hubspot_manual_handoff_task_copied",
          deal: "hubspot_manual_handoff_deal_copied"
        };
        const timelineItem = addActivity({
          entity_type: "system",
          entity_id: card.id,
          event_type: actionByType[blockType],
          actor_type: "human",
          actor_id: "mock-reviewer",
          summary: `${block.title} copied locally for manual HubSpot entry.`,
          action: actionByType[blockType],
          result: "success",
          riskLevel: card.risk_level,
          requiresHumanApproval: card.risk_level === "high",
          metadata_json: {
            workspace_item_id: card.workspace_item_id,
            handoff_card_id: card.id,
            copy_block_type: blockType,
            risk_level: card.risk_level,
            handoff_status: card.status,
            hubspot_api_called: false
          }
        });
        return mutationSuccess(card, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    markHubSpotHandoffManuallyEntered: (cardId) => {
      try {
        const card = findHubSpotManualHandoffCard(cardId);
        card.status = "manually_entered";
        card.manually_entered_at = now();
        const timelineItem = addActivity({
          entity_type: "system",
          entity_id: card.id,
          event_type: "hubspot_manual_handoff_marked_entered",
          actor_type: "human",
          actor_id: "mock-reviewer",
          summary: `Manual HubSpot entry marked complete for card ${card.id}.`,
          action: "hubspot_manual_handoff_marked_entered",
          result: "success",
          riskLevel: card.risk_level,
          requiresHumanApproval: card.risk_level === "high",
          metadata_json: {
            workspace_item_id: card.workspace_item_id,
            handoff_card_id: card.id,
            risk_level: card.risk_level,
            handoff_status: card.status,
            hubspot_api_called: false
          }
        });
        return mutationSuccess(card, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    skipHubSpotHandoff: (cardId, reason) => {
      try {
        const card = findHubSpotManualHandoffCard(cardId);
        card.status = "skipped";
        card.skipped_reason = reason;
        const timelineItem = addActivity({
          entity_type: "system",
          entity_id: card.id,
          event_type: "hubspot_manual_handoff_skipped",
          actor_type: "human",
          actor_id: "mock-reviewer",
          summary: reason,
          action: "hubspot_manual_handoff_skipped",
          result: "success",
          reason,
          riskLevel: card.risk_level,
          requiresHumanApproval: card.risk_level === "high",
          metadata_json: {
            workspace_item_id: card.workspace_item_id,
            handoff_card_id: card.id,
            risk_level: card.risk_level,
            handoff_status: card.status,
            hubspot_api_called: false
          }
        });
        return mutationSuccess(card, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    createManualEmailSendRecordFromWorkspaceItem: (workspaceItemId) => {
      try {
        const item = findEmailApprovalWorkspaceItem(workspaceItemId);
        const existing = data.manual_email_send_records.find((record) => record.workspace_item_id === item.id);
        if (existing) return mutationSuccess(existing);
        const draft = item.ai_reply_draft_id ? findDraft(item.ai_reply_draft_id) : undefined;
        if (!draft) throw new Error(`Reply draft not found for workspace item: ${item.id}`);
        if (item.approval_status !== "approved_for_manual_send") {
          const reason = "只有 approved_for_manual_send 的审核项才能准备人工发送。";
          const timelineItem = addActivity({
            entity_type: "email_message",
            entity_id: item.source_email_message_id,
            event_type: "manual_email_send_record_created",
            actor_type: "system",
            actor_id: "manual-email-send",
            summary: reason,
            action: "manual_email_send_record_created",
            result: "blocked",
            reason,
            blockedBy: "lifecycle",
            riskLevel: item.risk_level,
            requiresHumanApproval: item.human_approval_required,
            email_message_id: item.source_email_message_id,
            draft_id: item.ai_reply_draft_id ?? undefined,
            metadata_json: {
              workspace_item_id: item.id,
              draft_id: item.ai_reply_draft_id,
              email_message_id: item.source_email_message_id,
              send_status: "blocked",
              real_email_sent: false
            }
          });
          return mutationBlocked<ManualEmailSendRecord>({ reason, blockedBy: "lifecycle", timelineItem });
        }
        if (item.risk_level === "high" || draft.risk_level === "high") {
          const reason = "高风险审核项不能创建人工发送记录。";
          const timelineItem = addActivity({
            entity_type: "email_message",
            entity_id: item.source_email_message_id,
            event_type: "manual_email_send_record_created",
            actor_type: "system",
            actor_id: "safety-rules",
            summary: reason,
            action: "manual_email_send_record_created",
            result: "blocked",
            reason,
            blockedBy: "safety",
            riskLevel: "high",
            requiresHumanApproval: true,
            email_message_id: item.source_email_message_id,
            draft_id: item.ai_reply_draft_id ?? undefined,
            metadata_json: {
              workspace_item_id: item.id,
              draft_id: item.ai_reply_draft_id,
              email_message_id: item.source_email_message_id,
              send_status: "blocked",
              real_email_sent: false
            }
          });
          return mutationBlocked<ManualEmailSendRecord>({
            reason,
            blockedBy: "safety",
            requiresHumanApproval: true,
            riskLevel: "high",
            timelineItem
          });
        }
        const message = findEmailMessage(item.source_email_message_id);
        const baseRecord: Omit<ManualEmailSendRecord, "copy_blocks" | "export_blocks"> = {
          id: makeId("manual-send"),
          workspace_item_id: item.id,
          draft_id: draft.id,
          email_message_id: message.id,
          to_email: message.from_email,
          cc: [],
          subject: draft.subject,
          body: draft.body,
          send_status: "ready_for_manual_send",
          manually_sent_at: null,
          sent_by_user: null,
          follow_up_task_id: item.follow_up_task_id,
          notes: "系统不会自动发送邮件。请人工复制/导出后在邮箱中手动发送。",
          created_at: now(),
          updated_at: now()
        };
        const record: ManualEmailSendRecord = {
          ...baseRecord,
          copy_blocks: buildManualEmailCopyBlocks(baseRecord),
          export_blocks: buildManualEmailExportBlocks(baseRecord)
        };
        data.manual_email_send_records.push(record);
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: record.email_message_id,
          event_type: "manual_email_send_record_created",
          actor_type: "human",
          actor_id: "mock-reviewer",
          summary: "Manual email send record created. No email was sent.",
          action: "manual_email_send_record_created",
          result: "success",
          riskLevel: item.risk_level,
          requiresHumanApproval: item.human_approval_required,
          email_message_id: record.email_message_id,
          draft_id: record.draft_id,
          metadata_json: {
            workspace_item_id: item.id,
            manual_send_record_id: record.id,
            draft_id: record.draft_id,
            email_message_id: record.email_message_id,
            to_email: record.to_email,
            subject: record.subject,
            send_status: record.send_status,
            follow_up_task_id: record.follow_up_task_id,
            real_email_sent: false
          }
        });
        return mutationSuccess(record, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    markEmailDraftCopied: (recordId) => {
      try {
        const record = findManualEmailSendRecord(recordId);
        record.send_status = "copied";
        record.updated_at = now();
        record.copy_blocks.forEach((block) => {
          block.copied_at = block.copied_at ?? now();
        });
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: record.email_message_id,
          event_type: "manual_email_draft_copied",
          actor_type: "human",
          actor_id: "mock-reviewer",
          summary: "Manual email draft copied locally. No email was sent.",
          action: "manual_email_draft_copied",
          result: "success",
          email_message_id: record.email_message_id,
          draft_id: record.draft_id,
          metadata_json: {
            workspace_item_id: record.workspace_item_id,
            manual_send_record_id: record.id,
            draft_id: record.draft_id,
            email_message_id: record.email_message_id,
            to_email: record.to_email,
            subject: record.subject,
            send_status: record.send_status,
            manually_sent_at: record.manually_sent_at,
            follow_up_task_id: record.follow_up_task_id,
            real_email_sent: false
          }
        });
        return mutationSuccess(record, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    markEmailDraftExported: (recordId) => {
      try {
        const record = findManualEmailSendRecord(recordId);
        record.send_status = "exported";
        record.updated_at = now();
        record.export_blocks.forEach((block) => {
          block.exported_at = block.exported_at ?? now();
        });
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: record.email_message_id,
          event_type: "manual_email_draft_exported",
          actor_type: "human",
          actor_id: "mock-reviewer",
          summary: "Manual email draft exported locally. No email was sent.",
          action: "manual_email_draft_exported",
          result: "success",
          email_message_id: record.email_message_id,
          draft_id: record.draft_id,
          metadata_json: {
            workspace_item_id: record.workspace_item_id,
            manual_send_record_id: record.id,
            draft_id: record.draft_id,
            email_message_id: record.email_message_id,
            to_email: record.to_email,
            subject: record.subject,
            send_status: record.send_status,
            manually_sent_at: record.manually_sent_at,
            follow_up_task_id: record.follow_up_task_id,
            real_email_sent: false
          }
        });
        return mutationSuccess(record, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    markEmailManuallySent: (recordId, sentAt) => {
      try {
        const record = findManualEmailSendRecord(recordId);
        record.send_status = "manually_sent";
        record.manually_sent_at = sentAt;
        record.sent_by_user = "mock-reviewer";
        record.updated_at = now();
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: record.email_message_id,
          event_type: "manual_email_marked_sent",
          actor_type: "human",
          actor_id: "mock-reviewer",
          summary: "User marked email as manually sent outside Automation Hub. No system email was sent.",
          action: "manual_email_marked_sent",
          result: "success",
          email_message_id: record.email_message_id,
          draft_id: record.draft_id,
          metadata_json: {
            workspace_item_id: record.workspace_item_id,
            manual_send_record_id: record.id,
            draft_id: record.draft_id,
            email_message_id: record.email_message_id,
            to_email: record.to_email,
            subject: record.subject,
            send_status: record.send_status,
            manually_sent_at: record.manually_sent_at,
            follow_up_task_id: record.follow_up_task_id,
            real_email_sent: false
          }
        });
        return mutationSuccess(record, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    skipManualEmailSend: (recordId, reason) => {
      try {
        const record = findManualEmailSendRecord(recordId);
        record.send_status = "skipped";
        record.notes = reason;
        record.updated_at = now();
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: record.email_message_id,
          event_type: "manual_email_send_skipped",
          actor_type: "human",
          actor_id: "mock-reviewer",
          summary: reason,
          action: "manual_email_send_skipped",
          result: "success",
          reason,
          email_message_id: record.email_message_id,
          draft_id: record.draft_id,
          metadata_json: {
            workspace_item_id: record.workspace_item_id,
            manual_send_record_id: record.id,
            draft_id: record.draft_id,
            email_message_id: record.email_message_id,
            to_email: record.to_email,
            subject: record.subject,
            send_status: record.send_status,
            manually_sent_at: record.manually_sent_at,
            follow_up_task_id: record.follow_up_task_id,
            real_email_sent: false
          }
        });
        return mutationSuccess(record, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    createFollowUpAfterManualSend: (recordId) => {
      try {
        const record = findManualEmailSendRecord(recordId);
        if (record.follow_up_task_id) {
          const existing = findFollowUpTask(record.follow_up_task_id);
          return mutationSuccess(existing);
        }
        const workspace = findEmailApprovalWorkspaceItem(record.workspace_item_id);
        const leadId = workspace.lead_inbox_item_id ? data.lead_inbox.find((item) => item.id === workspace.lead_inbox_item_id)?.lead_id ?? null : null;
        const followUp: FollowUpTask = {
          id: makeId("follow-up-manual-send"),
          lead_id: leadId,
          customer_id: null,
          assigned_user_id: "mock-reviewer",
          task_title: `发送后跟进：${record.subject}`,
          task_status: "open",
          due_at: new Date(Date.now() + 3 * 86400000).toISOString(),
          created_at: now()
        };
        data.follow_up_tasks.push(followUp);
        record.follow_up_task_id = followUp.id;
        record.updated_at = now();
        const timelineItem = addActivity({
          entity_type: "email_message",
          entity_id: record.email_message_id,
          event_type: "post_send_follow_up_created",
          actor_type: "system",
          actor_id: "manual-email-send",
          summary: `Post manual-send follow-up created for ${record.subject}.`,
          action: "post_send_follow_up_created",
          result: "success",
          email_message_id: record.email_message_id,
          draft_id: record.draft_id,
          lead_id: followUp.lead_id ?? undefined,
          metadata_json: {
            workspace_item_id: record.workspace_item_id,
            manual_send_record_id: record.id,
            draft_id: record.draft_id,
            email_message_id: record.email_message_id,
            to_email: record.to_email,
            subject: record.subject,
            send_status: record.send_status,
            manually_sent_at: record.manually_sent_at,
            follow_up_task_id: followUp.id,
            real_email_sent: false
          }
        });
        return mutationSuccess(followUp, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    activateAgentRoutingPolicy: (policyId) => {
      try {
        const policy = findRoutingPolicy(policyId);
        policy.status = "active";
        policy.updated_at = now();
        const timelineItem = addActivity({
          entity_type: "agent_routing_policy",
          entity_id: policy.id,
          event_type: "routing_policy_activated",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Routing policy ${policy.policy_name} activated.`
        });
        return mutationSuccess(policy, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    deactivateAgentRoutingPolicy: (policyId) => {
      try {
        const policy = findRoutingPolicy(policyId);
        policy.status = "inactive";
        policy.updated_at = now();
        const timelineItem = addActivity({
          entity_type: "agent_routing_policy",
          entity_id: policy.id,
          event_type: "routing_policy_deactivated",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Routing policy ${policy.policy_name} deactivated.`
        });
        return mutationSuccess(policy, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    updateAgentRoutingPolicyApprovalFlag: (policyId, requiresHumanApproval) => {
      try {
        const policy = findRoutingPolicy(policyId);
        policy.requires_human_approval = requiresHumanApproval;
        policy.updated_at = now();
        const timelineItem = addActivity({
          entity_type: "agent_routing_policy",
          entity_id: policy.id,
          event_type: "routing_policy_approval_flag_updated",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Routing policy ${policy.policy_name} requires_human_approval set to ${requiresHumanApproval}.`
        });
        return mutationSuccess(policy, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    updateAgentRoutingPolicyRiskLimit: (policyId, riskLevelLimit) => {
      try {
        const policy = findRoutingPolicy(policyId);
        policy.risk_level_limit = riskLevelLimit;
        policy.updated_at = now();
        const timelineItem = addActivity({
          entity_type: "agent_routing_policy",
          entity_id: policy.id,
          event_type: "routing_policy_risk_limit_updated",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Routing policy ${policy.policy_name} risk limit set to ${riskLevelLimit}.`
        });
        return mutationSuccess(policy, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    attemptEnableHighRiskAutoExecute: (policyId): MutationResult<AgentRoutingPolicy> => {
      try {
        const policy = findRoutingPolicy(policyId);
        const reason = "高风险自动执行在当前阶段被安全规则阻止";
        const timelineItem = addActivity({
          entity_type: "agent_routing_policy",
          entity_id: policy.id,
          event_type: "routing_policy_high_risk_auto_execute_blocked",
          actor_type: "system",
          actor_id: "safety-rules",
          summary: reason,
          action: "attemptEnableHighRiskAutoExecute",
          result: "blocked",
          reason,
          blockedBy: "safety",
          riskLevel: "high",
          requiresHumanApproval: true
        });
        return mutationBlocked({
          reason,
          blockedBy: "safety",
          requiresHumanApproval: true,
          riskLevel: "high",
          entity: policy,
          timelineItem
        });
      } catch (error) {
        return fail(error);
      }
    },
    approveLead: (leadId) => {
      try {
        const lead = findLead(leadId);
        const transition = canTransitionLead(lead.lead_status, "qualified_lead");
        if (!transition.allowed && normalizeLeadState(lead.lead_status) !== "raw_lead") {
          return blocked("lead", lead.id, "approveLead", transition, lead);
        }
        lead.lead_status = "qualified_lead";
        lead.updated_at = now();
        const inboxItem = data.lead_inbox.find((item) => item.lead_id === leadId);
        if (inboxItem) {
          inboxItem.inbox_status = "qualified";
          inboxItem.updated_at = now();
        }
        const timelineItem = addActivity({
          entity_type: "lead",
          entity_id: lead.id,
          event_type: "lead_approved",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Lead ${lead.id} approved in mock review.`
        });
        return mutationSuccess(lead, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    disqualifyLead: (leadId, reason) => {
      try {
        const lead = findLead(leadId);
        const transition = canTransitionLead(lead.lead_status, "disqualified");
        if (!transition.allowed) return blocked("lead", lead.id, "disqualifyLead", transition, lead);
        lead.lead_status = "disqualified";
        lead.disqualification_reason = reason;
        lead.updated_at = now();
        const inboxItem = data.lead_inbox.find((item) => item.lead_id === leadId);
        if (inboxItem) {
          inboxItem.inbox_status = "rejected";
          inboxItem.updated_at = now();
        }
        const timelineItem = addActivity({
          entity_type: "lead",
          entity_id: lead.id,
          event_type: "lead_disqualified",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Lead ${lead.id} disqualified: ${reason}`
        });
        return mutationSuccess(lead, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    markDuplicateLead: (leadId, duplicateOfId) => {
      try {
        const lead = findLead(leadId);
        lead.duplicate_check_status = "duplicate";
        lead.duplicate_of_id = duplicateOfId;
        lead.updated_at = now();
        const timelineItem = addActivity({
          entity_type: "lead",
          entity_id: lead.id,
          event_type: "lead_marked_duplicate",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Lead ${lead.id} marked duplicate of ${duplicateOfId}.`
        });
        return mutationSuccess(lead, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    qualifyLead: (leadId) => {
      try {
        const lead = findLead(leadId);
        const transition = canTransitionLead(lead.lead_status, "qualified_lead");
        if (!transition.allowed && normalizeLeadState(lead.lead_status) !== "raw_lead") {
          return blocked("lead", lead.id, "qualifyLead", transition, lead);
        }
        lead.lead_status = "qualified_lead";
        lead.updated_at = now();
        const timelineItem = addActivity({
          entity_type: "lead",
          entity_id: lead.id,
          event_type: "lead_qualified",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Lead ${lead.id} qualified.`
        });
        return mutationSuccess(lead, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    moveLeadToHubSpotSyncQueue: (leadId) => queueHubSpotSync(leadId),
    approveDraft: (draftId) => {
      try {
        const draft = findDraft(draftId);
        const transition = canTransitionDraft(draft, "approved");
        if (!transition.allowed) return blocked("ai_draft", draft.id, "approveDraft", transition, draft);
        draft.draft_status = "approved";
        const timelineItem = addActivity({
          entity_type: "ai_draft",
          entity_id: draft.id,
          event_type: "draft_approved",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Draft ${draft.id} approved.`
        });
        return mutationSuccess(draft, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    rejectDraft: (draftId, reason) => {
      try {
        const draft = findDraft(draftId);
        const transition = canTransitionDraft(draft, "rejected");
        if (!transition.allowed) return blocked("ai_draft", draft.id, "rejectDraft", transition, draft);
        draft.draft_status = "rejected";
        const timelineItem = addActivity({
          entity_type: "ai_draft",
          entity_id: draft.id,
          event_type: "draft_rejected",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Draft ${draft.id} rejected: ${reason}`
        });
        return mutationSuccess(draft, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    editDraft: (draftId, updatedBody) => {
      try {
        const draft = findDraft(draftId);
        draft.body = updatedBody;
        draft.draft_status = "pending_review";
        const timelineItem = addActivity({
          entity_type: "ai_draft",
          entity_id: draft.id,
          event_type: "draft_edited",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Draft ${draft.id} edited and returned to pending_review.`
        });
        return mutationSuccess(draft, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    markDraftNeedsReview: (draftId) => {
      try {
        const draft = findDraft(draftId);
        const transition = canTransitionDraft(draft, "needs_revision");
        if (!transition.allowed) return blocked("ai_draft", draft.id, "markDraftNeedsReview", transition, draft);
        draft.draft_status = "needs_revision";
        const timelineItem = addActivity({
          entity_type: "ai_draft",
          entity_id: draft.id,
          event_type: "draft_needs_review",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Draft ${draft.id} marked as needing review.`
        });
        return mutationSuccess(draft, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    assignTaskToAgent: (taskId, agentId) => {
      try {
        const task = findTask(taskId);
        const transition = canTransitionTask(task.task_status, "assigned");
        if (!transition.allowed) return blocked("automation_task", task.id, "assignTaskToAgent", transition, task);
        task.assigned_agent_id = agentId;
        task.task_status = "assigned";
        const timelineItem = addActivity({
          entity_type: "automation_task",
          entity_id: task.id,
          event_type: "task_assigned",
          actor_type: "system",
          actor_id: "task-router",
          summary: `Task ${task.id} assigned to ${agentId}.`
        });
        return mutationSuccess(task, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    markTaskRunning: (taskId) => {
      try {
        const task = findTask(taskId);
        const transition = canTransitionTask(task.task_status, "running");
        if (!transition.allowed) return blocked("automation_task", task.id, "markTaskRunning", transition, task);
        task.task_status = "running";
        task.started_at = now();
        const timelineItem = addActivity({
          entity_type: "automation_task",
          entity_id: task.id,
          event_type: "task_running",
          actor_type: "system",
          actor_id: "task-router",
          summary: `Task ${task.id} marked running.`
        });
        return mutationSuccess(task, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    markTaskCompleted: (taskId, result) => {
      try {
        const task = findTask(taskId);
        const transition = canTransitionTask(task.task_status, "completed");
        if (!transition.allowed) return blocked("automation_task", task.id, "markTaskCompleted", transition, task);
        task.task_status = "completed";
        task.result_json = result;
        task.completed_at = now();
        const timelineItem = addActivity({
          entity_type: "automation_task",
          entity_id: task.id,
          event_type: "task_completed",
          actor_type: "system",
          actor_id: "task-router",
          summary: `Task ${task.id} completed.`,
          agent_name: typeof result.agent_name === "string" ? result.agent_name : undefined,
          riskLevel: task.risk_level,
          requiresHumanApproval: task.human_approval_required,
          metadata_json: {
            task_id: task.id,
            agent_name: result.agent_name,
            task_type: task.task_type,
            status: result.status,
            risk_level: task.risk_level,
            human_approval_required: task.human_approval_required
          }
        });
        return mutationSuccess(task, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    markTaskFailed: (taskId, errorMessage) => {
      try {
        const task = findTask(taskId);
        const transition = canTransitionTask(task.task_status, "failed");
        if (!transition.allowed) return blocked("automation_task", task.id, "markTaskFailed", transition, task);
        task.task_status = "failed";
        task.error_message = errorMessage;
        task.completed_at = now();
        const timelineItem = addActivity({
          entity_type: "automation_task",
          entity_id: task.id,
          event_type: "task_failed",
          actor_type: "system",
          actor_id: "task-router",
          summary: `Task ${task.id} failed: ${errorMessage}`
        });
        return mutationSuccess(task, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    createFollowUpTask: (payload: FollowUpTaskPayload) => {
      try {
        const task: FollowUpTask = {
          id: payload.id ?? makeId("follow"),
          lead_id: payload.lead_id,
          customer_id: payload.customer_id,
          assigned_user_id: payload.assigned_user_id,
          task_title: payload.task_title,
          task_status: payload.task_status ?? "open",
          due_at: payload.due_at,
          created_at: payload.created_at ?? now()
        };
        data.follow_up_tasks.push(task);
        const timelineItem = addActivity({
          entity_type: "automation_task",
          entity_id: task.id,
          event_type: "follow_up_task_created",
          actor_type: "system",
          actor_id: "automation-hub",
          summary: `Follow-up task ${task.id} created.`
        });
        return mutationSuccess(task, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    completeFollowUpTask: (taskId) => {
      try {
        const task = findFollowUpTask(taskId);
        const transition = canTransitionFollowUp(task.task_status, "completed");
        if (!transition.allowed) return blocked("automation_task", task.id, "completeFollowUpTask", transition, task);
        task.task_status = "completed";
        const timelineItem = addActivity({
          entity_type: "automation_task",
          entity_id: task.id,
          event_type: "follow_up_task_completed",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Follow-up task ${task.id} completed.`
        });
        return mutationSuccess(task, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    rescheduleFollowUpTask: (taskId, newDueDate) => {
      try {
        const task = findFollowUpTask(taskId);
        const transition = canTransitionFollowUp(task.task_status, "rescheduled");
        if (!transition.allowed) return blocked("automation_task", task.id, "rescheduleFollowUpTask", transition, task);
        task.due_at = newDueDate;
        task.task_status = "rescheduled";
        const timelineItem = addActivity({
          entity_type: "automation_task",
          entity_id: task.id,
          event_type: "follow_up_task_rescheduled",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `Follow-up task ${task.id} rescheduled to ${newDueDate}.`
        });
        return mutationSuccess(task, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    queueHubSpotSync,
    markHubSpotSyncMockBlocked: (syncLogId) => {
      try {
        const syncLog = findSyncLog(syncLogId);
        const transition = canTransitionHubSpotSync(syncLog.sync_status, "mock_blocked");
        if (!transition.allowed) return blocked("hubspot_sync", syncLog.id, "markHubSpotSyncMockBlocked", transition, syncLog);
        syncLog.sync_status = "mock_blocked";
        syncLog.blocked_reason = "Mock blocked: real HubSpot writes are disabled.";
        syncLog.response_json = {
          blocked: true,
          mock: true,
          reason: syncLog.blocked_reason
        };
        const timelineItem = addActivity({
          entity_type: "hubspot_sync",
          entity_id: syncLog.id,
          event_type: "hubspot_sync_mock_blocked",
          actor_type: "system",
          actor_id: "automation-hub",
          summary: syncLog.blocked_reason
        });
        return mutationSuccess(syncLog, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    markHubSpotSyncReady: (syncLogId) => {
      try {
        const syncLog = findSyncLog(syncLogId);
        const transition = canTransitionHubSpotSync(syncLog.sync_status, "ready");
        if (!transition.allowed) return blocked("hubspot_sync", syncLog.id, "markHubSpotSyncReady", transition, syncLog);
        syncLog.sync_status = "ready";
        const timelineItem = addActivity({
          entity_type: "hubspot_sync",
          entity_id: syncLog.id,
          event_type: "hubspot_sync_ready",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `HubSpot sync ${syncLog.id} marked ready for mock processing.`
        });
        return mutationSuccess(syncLog, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    attemptHubSpotRealSync: (syncLogId) => {
      try {
        const syncLog = findSyncLog(syncLogId);
        const transition = canTransitionHubSpotSync(syncLog.sync_status, "synced");
        return blocked("hubspot_sync", syncLog.id, "attemptHubSpotRealSync", transition, syncLog);
      } catch (error) {
        return fail(error);
      }
    },
    updateOpenClawEnvironmentProfileStatus: (profileId, status: OpenClawEnvironmentProfileStatus) => {
      try {
        const profile = findOpenClawProfile(profileId);
        profile.status = status;
        profile.updated_at = now();
        const timelineItem = addActivity({
          entity_type: "system",
          entity_id: profile.id,
          entity_label: profile.profile_name,
          event_type: "openclaw_profile_status_updated",
          actor_type: "human",
          actor_id: "mock-user",
          summary: `OpenClaw profile ${profile.profile_name} status updated to ${status}.`,
          action: "openclaw_profile_status_updated",
          result: "success",
          metadata_json: {
            profile_id: profile.id,
            profile_name: profile.profile_name,
            agent_name: profile.agent_name,
            workspace_path: profile.workspace_path,
            command_name: profile.command_name,
            real_execution_enabled: false,
            safe_detection_only: true
          }
        });
        return mutationSuccess(profile, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    recordOpenClawDetectionAudit: (profileId, detectionResult) => {
      try {
        const profile = findOpenClawProfile(profileId);
        const record: OpenClawDetectionAuditRecord = {
          id: makeId("openclaw-detection-audit"),
          profile_id: profile.id,
          profile_name: profile.profile_name,
          agent_name: profile.agent_name,
          workspace_path: profile.workspace_path,
          command_name: profile.command_name,
          detection_result: detectionResult,
          detection_status: detectionResult.overall_status,
          real_execution_enabled: false,
          safe_detection_only: true,
          created_at: now()
        };
        data.openclaw_detection_audit_records.push(record);
        profile.last_detection_status = record.detection_status;
        profile.last_detection_at = record.created_at;
        profile.status = record.detection_status === "available" || record.detection_status === "partial" ? "active" : "unavailable";
        profile.updated_at = record.created_at;
        const timelineItem = addActivity({
          entity_type: "system",
          entity_id: profile.id,
          entity_label: profile.profile_name,
          event_type: "openclaw_profile_detection_completed",
          actor_type: "system",
          actor_id: "openclaw-capability-service",
          summary: `OpenClaw profile ${profile.profile_name} detection recorded with ${record.detection_status}.`,
          action: "openclaw_profile_detection_completed",
          result: "success",
          metadata_json: {
            profile_id: profile.id,
            profile_name: profile.profile_name,
            agent_name: profile.agent_name,
            workspace_path: profile.workspace_path,
            command_name: profile.command_name,
            detection_status: record.detection_status,
            real_execution_enabled: false,
            safe_detection_only: true
          }
        });
        return mutationSuccess(record, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    recordOpenClawDryRunAudit: (profileId, dryRunResult: OpenClawTaskResult, filePaths = {}) => {
      try {
        const profile = findOpenClawProfile(profileId);
        const record: OpenClawDryRunAuditRecord = {
          id: makeId("openclaw-dry-run-audit"),
          profile_id: profile.id,
          profile_name: profile.profile_name,
          agent_name: profile.agent_name,
          task_id: dryRunResult.task_id,
          task_type: dryRunResult.task_type,
          dry_run_result: dryRunResult,
          dry_run_status: dryRunResult.status,
          input_file_path: filePaths.input_file_path ?? null,
          output_file_path: filePaths.output_file_path ?? null,
          real_execution_enabled: false,
          safe_detection_only: true,
          created_at: now()
        };
        data.openclaw_dry_run_audit_records.push(record);
        profile.last_dry_run_status = record.dry_run_status;
        profile.last_dry_run_at = record.created_at;
        profile.updated_at = record.created_at;
        const timelineItem = addActivity({
          entity_type: "automation_task",
          entity_id: dryRunResult.task_id,
          entity_label: `OpenClaw profile dry-run ${profile.profile_name}`,
          event_type: "openclaw_profile_dry_run_audit_recorded",
          actor_type: "system",
          actor_id: "openclaw-contract-service",
          summary: `OpenClaw profile ${profile.profile_name} dry-run audit recorded for ${dryRunResult.task_id}.`,
          action: "openclaw_profile_dry_run_audit_recorded",
          result: "success",
          agent_name: profile.agent_name ?? dryRunResult.agent_name,
          task_id: dryRunResult.task_id,
          riskLevel: dryRunResult.risk_level,
          requiresHumanApproval: dryRunResult.requires_human_approval,
          metadata_json: {
            profile_id: profile.id,
            profile_name: profile.profile_name,
            agent_name: profile.agent_name,
            workspace_path: profile.workspace_path,
            command_name: profile.command_name,
            task_id: dryRunResult.task_id,
            dry_run_status: dryRunResult.status,
            input_file_path: record.input_file_path,
            output_file_path: record.output_file_path,
            real_execution_enabled: false,
            safe_detection_only: true
          }
        });
        return mutationSuccess(record, timelineItem);
      } catch (error) {
        return fail(error);
      }
    },
    addActivityTimelineItem
  };
}

export const mockAutomationHubRepository = createMockAutomationHubRepository();
