import type {
  ActivityTimelineItem,
  ActivityTimelineFilter,
  ActivityTimelineSummary,
  AdapterMode,
  AIAnalysisResult,
  AIReplyDraft,
  AutomationAgent,
  AgentRoutingPolicy,
  AutomationTask,
  BusinessUnit,
  Client,
  Customer,
  CustomerCandidate,
  EmailMessage,
  EmailApprovalWorkspaceItem,
  EmailAnalysisResult,
  EmailIntakeMatchResult,
  EmailIntakeProcessingLog,
  EmailIntakeRule,
  EmailToLeadMappingResult,
  EmailMonitorRule,
  FollowUpTask,
  HubSpotSyncLog,
  HubSpotManualHandoffCard,
  IntegrationHealthItem,
  Lead,
  LeadInboxItem,
  MailAccount,
  MailAccountProfile,
  MailDedupeResult,
  MailFetchLog,
  MailMessageFetchResult,
  ManualHandoffCopyBlockType,
  ManualEmailSendRecord,
  MockBoundaryStatus,
  OrderSignal,
  RiskLevel
} from "../types/domain";
import type { MutationResult } from "../types/mutation";
import type {
  OpenClawCliDetectionResult,
  OpenClawDetectionAuditRecord,
  OpenClawDryRunAuditRecord,
  OpenClawEnvironmentProfile,
  OpenClawEnvironmentProfileStatus,
  OpenClawTaskResult
} from "../types/openClawContract";

export type FollowUpTaskPayload = Omit<FollowUpTask, "id" | "task_status" | "created_at"> &
  Partial<Pick<FollowUpTask, "id" | "task_status" | "created_at">>;

export type ActivityTimelinePayload = Omit<ActivityTimelineItem, "id" | "created_at"> &
  Partial<Pick<ActivityTimelineItem, "id" | "created_at">>;

export type MailFetchLogPayload = Omit<MailFetchLog, "id" | "created_at"> & Partial<Pick<MailFetchLog, "id" | "created_at">>;

export type CustomerCandidatePayload = Omit<CustomerCandidate, "id" | "created_at"> &
  Partial<Pick<CustomerCandidate, "id" | "created_at">>;
export type EmailIntakeProcessingLogPayload = Omit<EmailIntakeProcessingLog, "id" | "created_at"> &
  Partial<Pick<EmailIntakeProcessingLog, "id" | "created_at">>;

export interface HighRiskItem {
  id: string;
  entity_type: "lead" | "email_message" | "ai_draft" | "automation_task" | "order_signal" | "hubspot_sync";
  entity_label: string;
  risk_level: RiskLevel;
  human_approval_required: boolean;
  source_id?: string;
}

export interface ManualSendQueueSummary {
  total: number;
  not_ready_count: number;
  ready_count: number;
  copied_count: number;
  exported_count: number;
  manually_sent_count: number;
  skipped_count: number;
  blocked_count: number;
}

export interface AutomationHubReadRepository {
  getBusinessUnits(): BusinessUnit[];
  getClients(): Client[];
  getLeads(): Lead[];
  getCustomers(): Customer[];
  getLeadInboxItems(): LeadInboxItem[];
  getLeadInbox(): LeadInboxItem[];
  getMailAccounts(): MailAccount[];
  getMailAccountProfiles(): MailAccountProfile[];
  getMailAccountProfile(accountId: string): MailAccountProfile | undefined;
  getActiveReadOnlyMailAccounts(): MailAccountProfile[];
  getMailFetchLogs(): MailFetchLog[];
  getEmailMessagesByAccount(accountId: string): EmailMessage[];
  getEmailIntakeRules(): EmailIntakeRule[];
  getActiveEmailIntakeRules(): EmailIntakeRule[];
  getCustomerCandidates(): CustomerCandidate[];
  getEmailIntakeProcessingLogs(): EmailIntakeProcessingLog[];
  getPendingEmailAnalysisTasks(): AutomationTask[];
  getEmailAnalysisResults(): EmailAnalysisResult[];
  getEmailAnalysisResult(analysisId: string): EmailAnalysisResult | undefined;
  getEmailApprovalWorkspaceItems(): EmailApprovalWorkspaceItem[];
  getEmailApprovalWorkspaceItem(itemId: string): EmailApprovalWorkspaceItem | undefined;
  getHubSpotManualHandoffCards(): HubSpotManualHandoffCard[];
  getManualEmailSendRecords(): ManualEmailSendRecord[];
  getManualEmailSendRecord(recordId: string): ManualEmailSendRecord | undefined;
  getReadyForManualSendItems(): EmailApprovalWorkspaceItem[];
  getManualSendQueueSummary(): ManualSendQueueSummary;
  getAutomationAgents(): AutomationAgent[];
  getAutomationTasks(): AutomationTask[];
  getEmailMessages(): EmailMessage[];
  getEmailMonitorRules(): EmailMonitorRule[];
  getAIAnalysisResults(): AIAnalysisResult[];
  getAIReplyDrafts(): AIReplyDraft[];
  getFollowUpTasks(): FollowUpTask[];
  getOrderSignals(): OrderSignal[];
  getHubSpotSyncLogs(): HubSpotSyncLog[];
  getAgentRoutingPolicies(): AgentRoutingPolicy[];
  getOpenClawEnvironmentProfiles(): OpenClawEnvironmentProfile[];
  getOpenClawEnvironmentProfile(profileId: string): OpenClawEnvironmentProfile | undefined;
  getActiveOpenClawEnvironmentProfiles(): OpenClawEnvironmentProfile[];
  getOpenClawDetectionAuditRecords(): OpenClawDetectionAuditRecord[];
  getOpenClawDryRunAuditRecords(): OpenClawDryRunAuditRecord[];
}

export interface AutomationHubMutationRepository {
  activateAgentRoutingPolicy(policyId: string): MutationResult<AgentRoutingPolicy>;
  deactivateAgentRoutingPolicy(policyId: string): MutationResult<AgentRoutingPolicy>;
  updateAgentRoutingPolicyApprovalFlag(policyId: string, requiresHumanApproval: boolean): MutationResult<AgentRoutingPolicy>;
  updateAgentRoutingPolicyRiskLimit(policyId: string, riskLevelLimit: AgentRoutingPolicy["risk_level_limit"]): MutationResult<AgentRoutingPolicy>;
  attemptEnableHighRiskAutoExecute(policyId: string): MutationResult<AgentRoutingPolicy>;
  approveLead(leadId: string): MutationResult<Lead>;
  disqualifyLead(leadId: string, reason: string): MutationResult<Lead>;
  markDuplicateLead(leadId: string, duplicateOfId: string): MutationResult<Lead>;
  qualifyLead(leadId: string): MutationResult<Lead>;
  moveLeadToHubSpotSyncQueue(leadId: string): MutationResult<HubSpotSyncLog>;
  approveDraft(draftId: string): MutationResult<AIReplyDraft>;
  rejectDraft(draftId: string, reason: string): MutationResult<AIReplyDraft>;
  editDraft(draftId: string, updatedBody: string): MutationResult<AIReplyDraft>;
  markDraftNeedsReview(draftId: string): MutationResult<AIReplyDraft>;
  assignTaskToAgent(taskId: string, agentId: string): MutationResult<AutomationTask>;
  markTaskRunning(taskId: string): MutationResult<AutomationTask>;
  markTaskCompleted(taskId: string, result: Record<string, unknown>): MutationResult<AutomationTask>;
  markTaskFailed(taskId: string, errorMessage: string): MutationResult<AutomationTask>;
  createFollowUpTask(payload: FollowUpTaskPayload): MutationResult<FollowUpTask>;
  completeFollowUpTask(taskId: string): MutationResult<FollowUpTask>;
  rescheduleFollowUpTask(taskId: string, newDueDate: string): MutationResult<FollowUpTask>;
  queueHubSpotSync(leadId: string): MutationResult<HubSpotSyncLog>;
  markHubSpotSyncMockBlocked(syncLogId: string): MutationResult<HubSpotSyncLog>;
  markHubSpotSyncReady(syncLogId: string): MutationResult<HubSpotSyncLog>;
  attemptHubSpotRealSync(syncLogId: string): MutationResult<HubSpotSyncLog>;
  updateOpenClawEnvironmentProfileStatus(
    profileId: string,
    status: OpenClawEnvironmentProfileStatus
  ): MutationResult<OpenClawEnvironmentProfile>;
  recordOpenClawDetectionAudit(profileId: string, detectionResult: OpenClawCliDetectionResult): MutationResult<OpenClawDetectionAuditRecord>;
  recordOpenClawDryRunAudit(
    profileId: string,
    dryRunResult: OpenClawTaskResult,
    filePaths?: { input_file_path?: string | null; output_file_path?: string | null }
  ): MutationResult<OpenClawDryRunAuditRecord>;
  recordMailFetchLog(payload: MailFetchLogPayload): MutationResult<MailFetchLog>;
  saveFetchedEmailMessages(accountId: string, messages: MailMessageFetchResult[]): MutationResult<EmailMessage[]>;
  dedupeEmailMessages(messages: MailMessageFetchResult[]): MutationResult<MailDedupeResult>;
  processEmailMessageToLeadInbox(emailMessageId: string): MutationResult<EmailToLeadMappingResult>;
  processFetchedEmailsToLeadInbox(accountId: string): MutationResult<EmailToLeadMappingResult[]>;
  createCustomerCandidateFromEmail(emailMessageId: string): MutationResult<CustomerCandidate>;
  createLeadInboxItemFromEmail(emailMessageId: string, matchResult: EmailIntakeMatchResult): MutationResult<LeadInboxItem>;
  createEmailAnalysisTaskFromEmail(emailMessageId: string, leadInboxItemId: string): MutationResult<AutomationTask>;
  recordEmailIntakeProcessingLog(payload: EmailIntakeProcessingLogPayload): MutationResult<EmailIntakeProcessingLog>;
  routeEmailAnalysisTask(taskId: string): MutationResult<AutomationTask>;
  runEmailAnalysisControlledDryRun(taskId: string, profileId: string): MutationResult<AutomationTask>;
  createEmailAnalysisResultFromTask(taskId: string, openClawResult: Record<string, unknown>): MutationResult<EmailAnalysisResult>;
  createReplyDraftFromEmailAnalysis(analysisId: string): MutationResult<AIReplyDraft>;
  createFollowUpTaskFromEmailAnalysis(analysisId: string): MutationResult<FollowUpTask>;
  createEmailApprovalWorkspaceItemFromAnalysis(analysisId: string): MutationResult<EmailApprovalWorkspaceItem>;
  markDraftNeedsRevision(workspaceItemId: string, reason: string): MutationResult<EmailApprovalWorkspaceItem>;
  approveDraftForManualSend(workspaceItemId: string): MutationResult<EmailApprovalWorkspaceItem>;
  skipApprovalWorkspaceItem(workspaceItemId: string, reason: string): MutationResult<EmailApprovalWorkspaceItem>;
  addReviewerNotes(workspaceItemId: string, notes: string): MutationResult<EmailApprovalWorkspaceItem>;
  createHubSpotManualHandoffCard(workspaceItemId: string): MutationResult<HubSpotManualHandoffCard>;
  markHubSpotHandoffCopied(cardId: string): MutationResult<HubSpotManualHandoffCard>;
  markHubSpotHandoffCopyBlockCopied(cardId: string, blockType: ManualHandoffCopyBlockType): MutationResult<HubSpotManualHandoffCard>;
  markHubSpotHandoffManuallyEntered(cardId: string): MutationResult<HubSpotManualHandoffCard>;
  skipHubSpotHandoff(cardId: string, reason: string): MutationResult<HubSpotManualHandoffCard>;
  createManualEmailSendRecordFromWorkspaceItem(workspaceItemId: string): MutationResult<ManualEmailSendRecord>;
  markEmailDraftCopied(recordId: string): MutationResult<ManualEmailSendRecord>;
  markEmailDraftExported(recordId: string): MutationResult<ManualEmailSendRecord>;
  markEmailManuallySent(recordId: string, sentAt: string): MutationResult<ManualEmailSendRecord>;
  skipManualEmailSend(recordId: string, reason: string): MutationResult<ManualEmailSendRecord>;
  createFollowUpAfterManualSend(recordId: string): MutationResult<FollowUpTask>;
}

export interface AutomationHubAuditRepository {
  getActivityTimeline(): ActivityTimelineItem[];
  getActivityTimelineItems(filter?: ActivityTimelineFilter): ActivityTimelineItem[];
  getActivityTimelineSummary(filter?: ActivityTimelineFilter): ActivityTimelineSummary;
  addActivityTimelineItem(payload: ActivityTimelinePayload): MutationResult<ActivityTimelineItem>;
}

export interface AutomationHubQueryRepository {
  getQualifiedLeads(): Lead[];
  getPendingReviewDrafts(): AIReplyDraft[];
  getBlockedTasks(): AutomationTask[];
  getHighRiskItems(): HighRiskItem[];
  getPendingHubSpotSyncItems(): HubSpotSyncLog[];
  getOpenFollowUpTasks(): FollowUpTask[];
}

export interface AutomationHubIntegrationRepository {
  getIntegrationHealth(): IntegrationHealthItem[];
  getMockBoundaryStatus(): MockBoundaryStatus;
  getAdapterModes(): AdapterMode[];
}

export type AutomationHubRepository =
  AutomationHubReadRepository &
  AutomationHubMutationRepository &
  AutomationHubAuditRepository &
  AutomationHubQueryRepository &
  AutomationHubIntegrationRepository;
