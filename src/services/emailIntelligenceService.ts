import { mockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type { AutomationHubRepository } from "../repositories/types";
import type {
  AIReplyDraft,
  AutomationTask,
  CustomerCandidate,
  EmailApprovalWorkspaceItem,
  EmailAnalysisResult,
  EmailIntakeMatchResult,
  EmailMessage,
  EmailToLeadMappingResult,
  FollowUpTask,
  HubSpotManualHandoffCard,
  ManualEmailSendRecord,
  RiskLevel
} from "../types/domain";
import { mutationBlocked, mutationFailed, mutationSuccess, type MutationResult } from "../types/mutation";
import type { OpenClawTaskResult } from "../types/openClawContract";
import { sensitiveRiskTerms } from "../utils/sensitiveRiskTerms";

export interface EmailIntelligenceService {
  getMatchedEmails(): EmailMessage[];
  getPendingDrafts(): AIReplyDraft[];
  requiresHumanApproval(message: EmailMessage): boolean;
  approveReplyDraft(draftId: string): MutationResult<AIReplyDraft>;
  rejectReplyDraft(draftId: string, reason: string): MutationResult<AIReplyDraft>;
  editReplyDraft(draftId: string, updatedBody: string): MutationResult<AIReplyDraft>;
  matchEmailIntakeRules(emailMessage: EmailMessage): EmailIntakeMatchResult;
  detectEmailRisk(emailMessage: EmailMessage): { risk_level: RiskLevel; human_approval_required: boolean; risk_flags: string[] };
  extractCustomerCandidate(emailMessage: EmailMessage): MutationResult<CustomerCandidate>;
  mapEmailToLeadInbox(emailMessageId: string): MutationResult<EmailToLeadMappingResult>;
  createEmailAnalysisAutomationTask(emailMessageId: string, leadInboxItemId: string): MutationResult<AutomationTask>;
  processReadOnlyFetchedEmails(accountId: string): MutationResult<EmailToLeadMappingResult[]>;
  getPendingEmailAnalysisTasks(): AutomationTask[];
  routePendingEmailAnalysisTask(taskId: string): MutationResult<AutomationTask>;
  analyzeEmailTaskWithControlledDryRun(taskId: string, profileId: string): MutationResult<AutomationTask>;
  generateEmailAnalysisResult(taskId: string, openClawResult: OpenClawTaskResult | Record<string, unknown>): MutationResult<EmailAnalysisResult>;
  generateReplyDraftFromAnalysis(analysisId: string): MutationResult<AIReplyDraft>;
  generateFollowUpFromAnalysis(analysisId: string): MutationResult<FollowUpTask>;
  processEmailAnalysisTaskEndToEnd(taskId: string, profileId: string): MutationResult<EmailAnalysisResult>;
  createApprovalWorkspaceItemFromAnalysis(analysisId: string): MutationResult<EmailApprovalWorkspaceItem>;
  prepareHubSpotManualHandoff(workspaceItemId: string): MutationResult<HubSpotManualHandoffCard>;
  approveDraftForManualSend(workspaceItemId: string): MutationResult<EmailApprovalWorkspaceItem>;
  requestDraftRevision(workspaceItemId: string, reason: string): MutationResult<EmailApprovalWorkspaceItem>;
  markManualHandoffEntered(cardId: string): MutationResult<HubSpotManualHandoffCard>;
  prepareManualEmailSend(workspaceItemId: string): MutationResult<ManualEmailSendRecord>;
  copyManualEmailDraft(recordId: string): MutationResult<ManualEmailSendRecord>;
  exportManualEmailDraft(recordId: string): MutationResult<ManualEmailSendRecord>;
  markManualEmailSent(recordId: string): MutationResult<ManualEmailSendRecord>;
  createPostSendFollowUp(recordId: string): MutationResult<FollowUpTask>;
}

const highPriorityTerms = ["po", "purchase order", "reorder"];

function normalize(value: string): string {
  return value.toLowerCase();
}

function includesAny(haystack: string, needles: string[]): string[] {
  const normalized = normalize(haystack);
  return needles.filter((needle) => normalized.includes(normalize(needle)));
}

export function createEmailIntelligenceService(
  repository: AutomationHubRepository = mockAutomationHubRepository
): EmailIntelligenceService {
  const addTimeline = (
    action: string,
    message: EmailMessage,
    result: "success" | "blocked" | "failed" | "info",
    summary: string,
    metadata: Record<string, unknown> = {},
    reason?: string
  ) =>
    repository.addActivityTimelineItem({
      entity_type: "email_message",
      entity_id: message.id,
      event_type: action,
      actor_type: "system",
      actor_id: "email-intake-rule-engine",
      summary,
      action,
      result,
      reason,
      blockedBy: result === "blocked" ? "safety" : undefined,
      riskLevel: message.risk_level,
      requiresHumanApproval: message.human_approval_required,
      email_message_id: message.id,
      metadata_json: {
        email_message_id: message.id,
        account_id: message.mail_account_id,
        from_email: message.from_email,
        subject: message.subject,
        risk_level: message.risk_level,
        human_approval_required: message.human_approval_required,
        ...metadata
      }
    });

  const detectEmailRisk = (message: EmailMessage) => {
    const content = `${message.subject} ${message.body_preview} ${message.risk_flags.join(" ")}`;
    const riskFlags = Array.from(new Set([...message.risk_flags, ...includesAny(content, [...sensitiveRiskTerms, "wrong item", "missing item"])]));
    const highRisk = message.risk_level === "high" || riskFlags.length > 0 || message.human_approval_required;
    return {
      risk_level: highRisk ? ("high" as const) : message.risk_level,
      human_approval_required: highRisk,
      risk_flags: riskFlags
    };
  };

  const matchEmailIntakeRules = (message: EmailMessage): EmailIntakeMatchResult => {
    const content = `${message.subject} ${message.body_preview} ${message.from_email}`;
    const rules = repository.getActiveEmailIntakeRules();
    const matchedRule = rules.find((rule) => {
      if (rule.rule_type === "sender" && rule.sender_email) return normalize(rule.sender_email) === normalize(message.from_email);
      if (rule.rule_type === "domain" && rule.sender_domain) return normalize(message.from_email).endsWith(`@${normalize(rule.sender_domain)}`);
      if (rule.rule_type === "account") return rule.business_unit_id === message.business_unit_id || rule.client_id === message.client_id;
      return includesAny(content, rule.keywords).length > 0;
    });
    const risk = detectEmailRisk(message);
    if (!matchedRule) {
      return {
        email_message_id: message.id,
        matched: false,
        matched_rule_id: null,
        matched_rule_name: null,
        matched_keywords: [],
        risk_level: risk.risk_level,
        human_approval_required: risk.human_approval_required,
        target_task_type: "email_analysis",
        priority: risk.risk_level === "high" ? "high" : "normal",
        reason: "No active email intake rule matched."
      };
    }
    const matchedKeywords = includesAny(content, matchedRule.keywords);
    const highPriority = matchedKeywords.some((term) => highPriorityTerms.includes(normalize(term)));
    const humanApproval = matchedRule.human_approval_required || risk.human_approval_required;
    const riskLevel: RiskLevel = matchedRule.risk_level === "high" || risk.risk_level === "high" ? "high" : matchedRule.risk_level;
    return {
      email_message_id: message.id,
      matched: true,
      matched_rule_id: matchedRule.id,
      matched_rule_name: matchedRule.rule_name,
      matched_keywords: matchedKeywords,
      risk_level: riskLevel,
      human_approval_required: humanApproval,
      target_task_type: matchedRule.target_task_type,
      priority: riskLevel === "high" || highPriority ? "high" : "normal",
      reason: `Matched ${matchedRule.rule_name}.`
    };
  };

  const extractCustomerCandidate = (message: EmailMessage) => repository.createCustomerCandidateFromEmail(message.id);

  const createEmailAnalysisAutomationTask = (emailMessageId: string, leadInboxItemId: string) =>
    repository.createEmailAnalysisTaskFromEmail(emailMessageId, leadInboxItemId);

  const mapEmailToLeadInbox = (emailMessageId: string): MutationResult<EmailToLeadMappingResult> => {
    try {
      const message = repository.getEmailMessages().find((item) => item.id === emailMessageId);
      if (!message) return mutationFailed(`Email message not found: ${emailMessageId}`);
      if (message.direction !== "inbound") {
        const reason = "Only inbound read-only email can be mapped to Lead Inbox.";
        const timeline = addTimeline("email_to_lead_mapping_blocked", message, "blocked", reason, {}, reason).timelineItem;
        return mutationBlocked({ reason, blockedBy: "safety", timelineItem: timeline });
      }
      addTimeline("email_to_lead_mapping_started", message, "success", `Email to Lead Inbox mapping started for ${message.id}.`);
      const match = matchEmailIntakeRules(message);
      if (!match.matched) {
        addTimeline("email_intake_no_rule_matched", message, "info", `No email intake rule matched ${message.id}.`);
        repository.recordEmailIntakeProcessingLog({
          email_message_id: message.id,
          account_id: message.mail_account_id,
          matched_rule_id: null,
          lead_inbox_item_id: null,
          automation_task_id: null,
          customer_candidate_id: null,
          status: "no_rule_matched",
          reason: match.reason,
          risk_level: match.risk_level,
          human_approval_required: match.human_approval_required
        });
        return mutationSuccess({
          email_message_id: message.id,
          customer_candidate_id: null,
          lead_id: null,
          lead_inbox_item_id: null,
          automation_task_id: null,
          matched_rule_id: null,
          matched_keywords: [],
          risk_level: match.risk_level,
          human_approval_required: match.human_approval_required,
          status: "no_rule_matched",
          reason: match.reason
        });
      }
      addTimeline("email_intake_rule_matched", message, "success", `Email intake rule matched: ${match.matched_rule_name}.`, {
        matched_rule_id: match.matched_rule_id,
        matched_keywords: match.matched_keywords
      });
      if (match.risk_level === "high" || match.human_approval_required) {
        addTimeline("high_risk_email_flagged", message, "success", "High-risk email flagged for human approval.", {
          matched_rule_id: match.matched_rule_id,
          matched_keywords: match.matched_keywords
        });
      }
      const candidate = extractCustomerCandidate(message);
      const inboxItem = repository.createLeadInboxItemFromEmail(message.id, match);
      if (!candidate.entity || !inboxItem.entity) {
        return mutationFailed(candidate.errorMessage ?? inboxItem.errorMessage ?? "Email mapping failed.");
      }
      const task = createEmailAnalysisAutomationTask(message.id, inboxItem.entity.id);
      repository.recordEmailIntakeProcessingLog({
        email_message_id: message.id,
        account_id: message.mail_account_id,
        matched_rule_id: match.matched_rule_id,
        lead_inbox_item_id: inboxItem.entity.id,
        automation_task_id: task.entity?.id ?? null,
        customer_candidate_id: candidate.entity.id,
        status: "mapped",
        risk_level: match.risk_level,
        human_approval_required: match.human_approval_required
      });
      const timeline = addTimeline("email_to_lead_mapping_completed", message, "success", `Email ${message.id} mapped to Lead Inbox.`, {
        matched_rule_id: match.matched_rule_id,
        matched_keywords: match.matched_keywords,
        lead_inbox_item_id: inboxItem.entity.id,
        automation_task_id: task.entity?.id,
        customer_candidate_id: candidate.entity.id
      }).timelineItem;
      return mutationSuccess(
        {
          email_message_id: message.id,
          customer_candidate_id: candidate.entity.id,
          lead_id: inboxItem.entity.lead_id,
          lead_inbox_item_id: inboxItem.entity.id,
          automation_task_id: task.entity?.id ?? null,
          matched_rule_id: match.matched_rule_id,
          matched_keywords: match.matched_keywords,
          risk_level: match.risk_level,
          human_approval_required: match.human_approval_required,
          status: "mapped"
        },
        timeline
      );
    } catch (error) {
      return mutationFailed(error instanceof Error ? error.message : String(error));
    }
  };

  const processReadOnlyFetchedEmails = (accountId: string): MutationResult<EmailToLeadMappingResult[]> => {
    const messages = repository.getEmailMessagesByAccount(accountId).filter((message) => message.direction === "inbound");
    const results = messages.map((message) => mapEmailToLeadInbox(message.id)).filter((result) => result.entity).map((result) => result.entity!);
    return mutationSuccess(results);
  };

  const routePendingEmailAnalysisTask = (taskId: string) => repository.routeEmailAnalysisTask(taskId);

  const analyzeEmailTaskWithControlledDryRun = (taskId: string, profileId: string) => {
    const task = repository.getAutomationTasks().find((item) => item.id === taskId);
    if (task) {
      repository.addActivityTimelineItem({
        entity_type: "automation_task",
        entity_id: task.id,
        event_type: "email_analysis_dry_run_started",
        actor_type: "system",
        actor_id: "email-intelligence",
        summary: `Email analysis controlled dry-run started for ${task.id}.`,
        action: "email_analysis_dry_run_started",
        result: "success",
        task_id: task.id,
        email_message_id: task.email_message_id ?? undefined,
        metadata_json: {
          email_message_id: task.email_message_id,
          automation_task_id: task.id,
          profile_id: profileId,
          risk_level: task.risk_level,
          human_approval_required: task.human_approval_required
        }
      });
    }
    const result = repository.runEmailAnalysisControlledDryRun(taskId, profileId);
    if (!result.allowed && task) {
      repository.addActivityTimelineItem({
        entity_type: "automation_task",
        entity_id: task.id,
        event_type: "email_analysis_dry_run_blocked",
        actor_type: "system",
        actor_id: "email-intelligence",
        summary: result.reason ?? "Email analysis dry-run blocked.",
        action: "email_analysis_dry_run_blocked",
        result: "blocked",
        reason: result.reason,
        blockedBy: result.blockedBy ?? "safety",
        task_id: task.id,
        email_message_id: task.email_message_id ?? undefined
      });
    }
    return result;
  };

  const generateEmailAnalysisResult = (taskId: string, openClawResult: OpenClawTaskResult | Record<string, unknown>) =>
    repository.createEmailAnalysisResultFromTask(taskId, openClawResult as unknown as Record<string, unknown>);

  const generateReplyDraftFromAnalysis = (analysisId: string) => repository.createReplyDraftFromEmailAnalysis(analysisId);

  const generateFollowUpFromAnalysis = (analysisId: string) => repository.createFollowUpTaskFromEmailAnalysis(analysisId);

  const processEmailAnalysisTaskEndToEnd = (taskId: string, profileId: string): MutationResult<EmailAnalysisResult> => {
    const routed = routePendingEmailAnalysisTask(taskId);
    if (!routed.allowed || !routed.entity) return routed as unknown as MutationResult<EmailAnalysisResult>;
    const dryRun = analyzeEmailTaskWithControlledDryRun(taskId, profileId);
    if (!dryRun.allowed || !dryRun.entity?.result_json) return dryRun as unknown as MutationResult<EmailAnalysisResult>;
    const analysis = generateEmailAnalysisResult(taskId, dryRun.entity.result_json);
    if (analysis.entity) {
      generateReplyDraftFromAnalysis(analysis.entity.id);
      generateFollowUpFromAnalysis(analysis.entity.id);
    }
    return analysis;
  };

  const createApprovalWorkspaceItemFromAnalysis = (analysisId: string) =>
    repository.createEmailApprovalWorkspaceItemFromAnalysis(analysisId);

  const prepareHubSpotManualHandoff = (workspaceItemId: string) => repository.createHubSpotManualHandoffCard(workspaceItemId);

  const approveDraftForManualSend = (workspaceItemId: string) => repository.approveDraftForManualSend(workspaceItemId);

  const requestDraftRevision = (workspaceItemId: string, reason: string) => repository.markDraftNeedsRevision(workspaceItemId, reason);

  const markManualHandoffEntered = (cardId: string) => repository.markHubSpotHandoffManuallyEntered(cardId);

  const prepareManualEmailSend = (workspaceItemId: string) => repository.createManualEmailSendRecordFromWorkspaceItem(workspaceItemId);

  const copyManualEmailDraft = (recordId: string) => repository.markEmailDraftCopied(recordId);

  const exportManualEmailDraft = (recordId: string) => repository.markEmailDraftExported(recordId);

  const markManualEmailSent = (recordId: string) => repository.markEmailManuallySent(recordId, new Date().toISOString());

  const createPostSendFollowUp = (recordId: string) => repository.createFollowUpAfterManualSend(recordId);

  return {
    getMatchedEmails: () => repository.getEmailMessages(),
    getPendingDrafts: () => repository.getPendingReviewDrafts(),
    requiresHumanApproval: (message) =>
      detectEmailRisk(message).human_approval_required ||
      message.risk_flags.some((flag) => sensitiveRiskTerms.includes(flag as (typeof sensitiveRiskTerms)[number])),
    approveReplyDraft: repository.approveDraft,
    rejectReplyDraft: repository.rejectDraft,
    editReplyDraft: repository.editDraft,
    matchEmailIntakeRules,
    detectEmailRisk,
    extractCustomerCandidate,
    mapEmailToLeadInbox,
    createEmailAnalysisAutomationTask,
    processReadOnlyFetchedEmails,
    getPendingEmailAnalysisTasks: repository.getPendingEmailAnalysisTasks,
    routePendingEmailAnalysisTask,
    analyzeEmailTaskWithControlledDryRun,
    generateEmailAnalysisResult,
    generateReplyDraftFromAnalysis,
    generateFollowUpFromAnalysis,
    processEmailAnalysisTaskEndToEnd,
    createApprovalWorkspaceItemFromAnalysis,
    prepareHubSpotManualHandoff,
    approveDraftForManualSend,
    requestDraftRevision,
    markManualHandoffEntered,
    prepareManualEmailSend,
    copyManualEmailDraft,
    exportManualEmailDraft,
    markManualEmailSent,
    createPostSendFollowUp
  };
}

export const emailIntelligenceService = createEmailIntelligenceService();

export const getMatchedEmails = emailIntelligenceService.getMatchedEmails;
export const getPendingDrafts = emailIntelligenceService.getPendingDrafts;
export const requiresHumanApproval = emailIntelligenceService.requiresHumanApproval;
