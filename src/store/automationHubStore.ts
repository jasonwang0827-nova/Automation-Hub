import { createEmailAdapter, createHubSpotAdapter, createOpenClawAdapter } from "../adapters/factory";
import { DEFAULT_ENVIRONMENT_MODE, type EnvironmentMode } from "../config/environment";
import { getFeatureFlags } from "../config/featureFlags";
import { createAutomationHubRepository } from "../repositories/factory";
import type { AutomationHubRepository } from "../repositories/types";
import { createOpenClawContractService } from "../services/openClawContractService";
import { createOpenClawArtifactRegistryService } from "../services/openClawArtifactRegistryService";
import { createOpenClawCapabilityService } from "../services/openClawCapabilityService";
import { createOpenClawControlledDryRunService } from "../services/openClawControlledDryRunService";
import { createMailReadOnlyService } from "../services/mailReadOnlyService";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";
import { createSystemHealthService } from "../services/systemHealthService";
import { createTaskRouterService } from "../services/taskRouterService";
import type { ActivityTimelineFilter, AutomationTask } from "../types/domain";
import type { OpenClawTaskResult } from "../types/openClawContract";
import type { OpenClawTaskPreview } from "../services/openClawContractService";
import type { MutationResult } from "../types/mutation";

export type PageFeedbackKey =
  | "lead-inbox"
  | "lead-review"
  | "mail-accounts"
  | "automation-agents"
  | "automation-tasks"
  | "openclaw-preview"
  | "matched-emails"
  | "email-approval-workspace"
  | "ai-draft-review"
  | "follow-up-tasks"
  | "hubspot-sync"
  | "settings-rules"
  | "system-health";

export function createAutomationHubStore(
  repository: AutomationHubRepository = createAutomationHubRepository(DEFAULT_ENVIRONMENT_MODE),
  mode: EnvironmentMode = DEFAULT_ENVIRONMENT_MODE
) {
  const pageFeedback = new Map<PageFeedbackKey, MutationResult<unknown>>();
  const activityTimelineFilters: ActivityTimelineFilter = {};
  let emailApprovalQueueFilter = "all";
  let selectedOpenClawPreviewTaskId: string | null = null;
  let selectedOpenClawProfileId: string | null = null;
  const adapters = {
    email: createEmailAdapter(mode),
    openClaw: createOpenClawAdapter(mode),
    hubSpot: createHubSpotAdapter(mode)
  };
  const taskRouterService = createTaskRouterService(repository, adapters.openClaw);
  const mailReadOnlyService = createMailReadOnlyService(repository, adapters.email);
  const emailIntelligenceService = createEmailIntelligenceService(repository);
  const artifactRegistryService = createOpenClawArtifactRegistryService(repository);
  const openClawContractService = createOpenClawContractService(repository, mode, adapters.openClaw, artifactRegistryService);
  const controlledDryRunAdapter = createOpenClawAdapter("dry_run");
  const controlledDryRunService = createOpenClawControlledDryRunService({
    repository,
    openClawAdapter: controlledDryRunAdapter,
    artifactRegistry: artifactRegistryService,
    contractService: createOpenClawContractService(repository, "dry_run", controlledDryRunAdapter, artifactRegistryService)
  });
  const openClawCapabilityService = createOpenClawCapabilityService({ repository });
  const systemHealthService = createSystemHealthService({
    repository,
    environmentMode: mode,
    getOpenClawCliDryRunStatus: adapters.openClaw.getCliDryRunStatus
  });

  return {
    environmentMode: mode,
    adapters,
    getEnvironmentMode: () => mode,
    getFeatureFlags,
    validateMailReadOnlyPreflight: mailReadOnlyService.validateMailReadOnlyPreflight,
    fetchMailAccountReadOnly: mailReadOnlyService.fetchMailAccountReadOnly,
    fetchAllActiveReadOnlyMailAccounts: mailReadOnlyService.fetchAllActiveReadOnlyMailAccounts,
    dedupeFetchedMessages: mailReadOnlyService.dedupeFetchedMessages,
    saveFetchedMessages: mailReadOnlyService.saveFetchedMessages,
    getMailFetchSummary: mailReadOnlyService.getMailFetchSummary,
    attemptSendEmailBlocked: mailReadOnlyService.attemptSendEmailBlocked,
    matchEmailIntakeRules: emailIntelligenceService.matchEmailIntakeRules,
    detectEmailRisk: emailIntelligenceService.detectEmailRisk,
    extractCustomerCandidate: emailIntelligenceService.extractCustomerCandidate,
    mapEmailToLeadInbox: emailIntelligenceService.mapEmailToLeadInbox,
    createEmailAnalysisAutomationTask: emailIntelligenceService.createEmailAnalysisAutomationTask,
    processReadOnlyFetchedEmails: emailIntelligenceService.processReadOnlyFetchedEmails,
    getPendingEmailAnalysisTasks: emailIntelligenceService.getPendingEmailAnalysisTasks,
    routePendingEmailAnalysisTask: emailIntelligenceService.routePendingEmailAnalysisTask,
    analyzeEmailTaskWithControlledDryRun: emailIntelligenceService.analyzeEmailTaskWithControlledDryRun,
    generateEmailAnalysisResult: emailIntelligenceService.generateEmailAnalysisResult,
    generateReplyDraftFromAnalysis: emailIntelligenceService.generateReplyDraftFromAnalysis,
    generateFollowUpFromAnalysis: emailIntelligenceService.generateFollowUpFromAnalysis,
    processEmailAnalysisTaskEndToEnd: emailIntelligenceService.processEmailAnalysisTaskEndToEnd,
    createApprovalWorkspaceItemFromAnalysis: emailIntelligenceService.createApprovalWorkspaceItemFromAnalysis,
    prepareHubSpotManualHandoff: emailIntelligenceService.prepareHubSpotManualHandoff,
    approveDraftForManualSend: emailIntelligenceService.approveDraftForManualSend,
    requestDraftRevision: emailIntelligenceService.requestDraftRevision,
    markManualHandoffEntered: emailIntelligenceService.markManualHandoffEntered,
    prepareManualEmailSend: emailIntelligenceService.prepareManualEmailSend,
    copyManualEmailDraft: emailIntelligenceService.copyManualEmailDraft,
    exportManualEmailDraft: emailIntelligenceService.exportManualEmailDraft,
    markManualEmailSent: emailIntelligenceService.markManualEmailSent,
    createPostSendFollowUp: emailIntelligenceService.createPostSendFollowUp,
    getSystemHealthStatus: systemHealthService.getSystemHealthStatus,
    getDisabledRealOperations: systemHealthService.getDisabledRealOperations,
    getEnabledMockBoundaries: systemHealthService.getEnabledMockBoundaries,
    getLatestSystemHealthAuditSummary: systemHealthService.getLatestSystemHealthAuditSummary,
    getOpenClawCliDryRunStatus: systemHealthService.getOpenClawCliDryRunStatus,
    getLastOpenClawDryRunAudit: systemHealthService.getLastOpenClawDryRunAudit,
    auditSystemHealth: systemHealthService.auditSystemHealth,
    getOpenClawTaskPreview: openClawContractService.getOpenClawTaskPreview,
    getOpenClawDryRunPreview: openClawContractService.getOpenClawDryRunPreview,
    validateTaskPayloadPreview: openClawContractService.validateTaskPayloadPreview,
    auditOpenClawTaskPreview: openClawContractService.auditOpenClawTaskPreview,
    auditOpenClawDryRunPreview: openClawContractService.auditOpenClawDryRunPreview,
    writeOpenClawCliDryRunPayload: openClawContractService.writeOpenClawCliDryRunPayload,
    runOpenClawCliDryRunWrapper: openClawContractService.runOpenClawCliDryRunWrapper,
    getLastOpenClawCliDryRunResult: adapters.openClaw.getLastCliDryRunResult,
    getLastOpenClawCliDryRunFilePaths: adapters.openClaw.getLastCliDryRunFilePaths,
    getLastOpenClawCliSafetyCheck: adapters.openClaw.getLastSafetyCheck,
    getDryRunArtifacts: artifactRegistryService.getDryRunArtifacts,
    getRecentDryRunArtifacts: artifactRegistryService.getRecentDryRunArtifacts,
    getDryRunArtifactByTaskId: artifactRegistryService.getDryRunArtifactByTaskId,
    cleanupOldDryRunArtifacts: artifactRegistryService.cleanupOldDryRunArtifacts,
    getArtifactRegistrySummary: artifactRegistryService.getArtifactRegistrySummary,
    getOpenClawCapabilityStatus: openClawCapabilityService.getOpenClawCapabilityStatus,
    auditOpenClawCapabilities: openClawCapabilityService.auditOpenClawCapabilities,
    detectOpenClawProfile: openClawCapabilityService.detectOpenClawProfile,
    auditOpenClawProfile: openClawCapabilityService.auditOpenClawProfile,
    getLastProfileDetection: openClawCapabilityService.getLastProfileDetection,
    getLastOpenClawCapabilityAudit: openClawCapabilityService.getLastOpenClawCapabilityAudit,
    validateControlledDryRunPreflight: controlledDryRunService.validateControlledDryRunPreflight,
    writeControlledDryRunPayload: controlledDryRunService.writeControlledDryRunPayload,
    executeControlledDryRunWrapper: controlledDryRunService.executeControlledDryRunWrapper,
    persistControlledDryRunResult: controlledDryRunService.persistControlledDryRunResult,
    runControlledDryRun: controlledDryRunService.runControlledDryRun,
    getControlledDryRunSummary: controlledDryRunService.getControlledDryRunSummary,
    selectedOpenClawProfileId,
    setSelectedOpenClawProfileId: (profileId: string) => {
      selectedOpenClawProfileId = profileId;
    },
    getSelectedOpenClawProfileId: () => selectedOpenClawProfileId,
    getSelectedOpenClawProfile: () =>
      repository.getOpenClawEnvironmentProfile(selectedOpenClawProfileId ?? "") ?? repository.getActiveOpenClawEnvironmentProfiles()[0],
    selectedOpenClawPreviewTaskId,
    setSelectedOpenClawPreviewTaskId: (taskId: string) => {
      selectedOpenClawPreviewTaskId = taskId;
    },
    getSelectedOpenClawPreviewTaskId: () => selectedOpenClawPreviewTaskId,
    setEmailApprovalQueueFilter: (filter: string) => {
      emailApprovalQueueFilter = filter;
    },
    getEmailApprovalQueueFilter: () => emailApprovalQueueFilter,
    getSelectedOpenClawTaskPreview: (): {
      selectedTask: AutomationTask | undefined;
      payload: OpenClawTaskPreview["payload"] | null;
      validation: boolean;
      dryRunResult: OpenClawTaskResult | null;
      safetySummary: OpenClawTaskPreview["safetySummary"] | null;
    } => {
      const tasks = repository.getAutomationTasks();
      const selectedTask = tasks.find((task) => task.id === selectedOpenClawPreviewTaskId) ?? tasks[0];
      if (!selectedTask) {
        return {
          selectedTask: undefined,
          payload: null,
          validation: false,
          dryRunResult: null,
          safetySummary: null
        };
      }
      if (!selectedOpenClawPreviewTaskId) selectedOpenClawPreviewTaskId = selectedTask.id;
      const preview = openClawContractService.getOpenClawTaskPreview(selectedTask.id);
      const selectedProfile =
        repository.getOpenClawEnvironmentProfile(selectedOpenClawProfileId ?? "") ??
        repository
          .getActiveOpenClawEnvironmentProfiles()
          .find((profile) => profile.agent_name && profile.agent_name === preview.payload.agent_name) ??
        repository.getActiveOpenClawEnvironmentProfiles()[0];
      if (selectedProfile) {
        preview.payload.metadata = {
          ...preview.payload.metadata,
          profile_id: selectedProfile.id,
          profile_name: selectedProfile.profile_name,
          profile_workspace_path: selectedProfile.workspace_path
        };
        preview.dryRunResult.result_json = {
          ...preview.dryRunResult.result_json,
          profile_id: selectedProfile.id,
          profile_name: selectedProfile.profile_name,
          profile_workspace_path: selectedProfile.workspace_path
        };
      }
      return {
        selectedTask,
        payload: preview.payload,
        validation: preview.payloadValidation,
        dryRunResult: preview.dryRunResult,
        safetySummary: preview.safetySummary
      };
    },
    pageFeedback,
    setPageFeedback: (pageKey: PageFeedbackKey, mutationResult: MutationResult<unknown>) => {
      pageFeedback.set(pageKey, mutationResult);
    },
    getPageFeedback: (pageKey: PageFeedbackKey) => pageFeedback.get(pageKey),
    clearPageFeedback: (pageKey: PageFeedbackKey) => {
      pageFeedback.delete(pageKey);
    },
    activityTimelineFilters,
    setActivityTimelineFilter: <K extends keyof ActivityTimelineFilter>(key: K, value: ActivityTimelineFilter[K] | undefined) => {
      if (value === undefined || value === "" || value === null) {
        delete activityTimelineFilters[key];
      } else {
        activityTimelineFilters[key] = value;
      }
    },
    clearActivityTimelineFilters: () => {
      Object.keys(activityTimelineFilters).forEach((key) => {
        delete activityTimelineFilters[key as keyof ActivityTimelineFilter];
      });
    },
    getBusinessUnits: repository.getBusinessUnits,
    getClients: repository.getClients,
    getLeads: repository.getLeads,
    getCustomers: repository.getCustomers,
    getLeadInboxItems: repository.getLeadInboxItems,
    getLeadInbox: repository.getLeadInbox,
    getMailAccounts: repository.getMailAccounts,
    getMailAccountProfiles: repository.getMailAccountProfiles,
    getMailAccountProfile: repository.getMailAccountProfile,
    getActiveReadOnlyMailAccounts: repository.getActiveReadOnlyMailAccounts,
    getMailFetchLogs: repository.getMailFetchLogs,
    getEmailMessagesByAccount: repository.getEmailMessagesByAccount,
    getEmailIntakeRules: repository.getEmailIntakeRules,
    getActiveEmailIntakeRules: repository.getActiveEmailIntakeRules,
    getCustomerCandidates: repository.getCustomerCandidates,
    getEmailIntakeProcessingLogs: repository.getEmailIntakeProcessingLogs,
    getEmailAnalysisResults: repository.getEmailAnalysisResults,
    getEmailAnalysisResult: repository.getEmailAnalysisResult,
    getEmailApprovalWorkspaceItems: repository.getEmailApprovalWorkspaceItems,
    getEmailApprovalWorkspaceItem: repository.getEmailApprovalWorkspaceItem,
    getHubSpotManualHandoffCards: repository.getHubSpotManualHandoffCards,
    getManualEmailSendRecords: repository.getManualEmailSendRecords,
    getManualEmailSendRecord: repository.getManualEmailSendRecord,
    getReadyForManualSendItems: repository.getReadyForManualSendItems,
    getManualSendQueueSummary: repository.getManualSendQueueSummary,
    getAutomationAgents: repository.getAutomationAgents,
    getAgentRoutingPolicies: repository.getAgentRoutingPolicies,
    getOpenClawEnvironmentProfiles: repository.getOpenClawEnvironmentProfiles,
    getOpenClawEnvironmentProfile: repository.getOpenClawEnvironmentProfile,
    getActiveOpenClawEnvironmentProfiles: repository.getActiveOpenClawEnvironmentProfiles,
    getOpenClawDetectionAuditRecords: repository.getOpenClawDetectionAuditRecords,
    getOpenClawDryRunAuditRecords: repository.getOpenClawDryRunAuditRecords,
    getAutomationTasks: repository.getAutomationTasks,
    getRoutingPolicies: taskRouterService.getRoutingPolicies,
    getEmailMessages: repository.getEmailMessages,
    getEmailMonitorRules: repository.getEmailMonitorRules,
    getAIAnalysisResults: repository.getAIAnalysisResults,
    getAIReplyDrafts: repository.getAIReplyDrafts,
    getFollowUpTasks: repository.getFollowUpTasks,
    getOrderSignals: repository.getOrderSignals,
    getHubSpotSyncLogs: repository.getHubSpotSyncLogs,
    getActivityTimeline: repository.getActivityTimeline,
    getActivityTimelineItems: (filter?: ActivityTimelineFilter) =>
      repository.getActivityTimelineItems(filter ?? activityTimelineFilters),
    getActivityTimelineSummary: (filter?: ActivityTimelineFilter) =>
      repository.getActivityTimelineSummary(filter ?? activityTimelineFilters),
    getQualifiedLeads: repository.getQualifiedLeads,
    getPendingReviewDrafts: repository.getPendingReviewDrafts,
    getBlockedTasks: repository.getBlockedTasks,
    getHighRiskItems: repository.getHighRiskItems,
    getPendingHubSpotSyncItems: repository.getPendingHubSpotSyncItems,
    getOpenFollowUpTasks: repository.getOpenFollowUpTasks,
    getIntegrationHealth: repository.getIntegrationHealth,
    getMockBoundaryStatus: repository.getMockBoundaryStatus,
    getAdapterModes: repository.getAdapterModes,
    approveLead: repository.approveLead,
    disqualifyLead: repository.disqualifyLead,
    markDuplicateLead: repository.markDuplicateLead,
    qualifyLead: repository.qualifyLead,
    moveLeadToHubSpotSyncQueue: repository.moveLeadToHubSpotSyncQueue,
    approveDraft: repository.approveDraft,
    rejectDraft: repository.rejectDraft,
    editDraft: repository.editDraft,
    markDraftNeedsReview: repository.markDraftNeedsReview,
    assignTaskToAgent: repository.assignTaskToAgent,
    markTaskRunning: repository.markTaskRunning,
    markTaskCompleted: repository.markTaskCompleted,
    markTaskFailed: repository.markTaskFailed,
    routeTask: taskRouterService.routeTask,
    executeTaskMock: taskRouterService.executeTaskMock,
    completeTaskWithMockResult: taskRouterService.completeTaskWithMockResult,
    activatePolicy: taskRouterService.activatePolicy,
    deactivatePolicy: taskRouterService.deactivatePolicy,
    updatePolicyApprovalFlag: taskRouterService.updatePolicyApprovalFlag,
    updatePolicyRiskLimit: taskRouterService.updatePolicyRiskLimit,
    attemptEnableHighRiskAutoExecute: taskRouterService.attemptEnableHighRiskAutoExecute,
    createFollowUpTask: repository.createFollowUpTask,
    completeFollowUpTask: repository.completeFollowUpTask,
    rescheduleFollowUpTask: repository.rescheduleFollowUpTask,
    queueHubSpotSync: repository.queueHubSpotSync,
    markHubSpotSyncMockBlocked: repository.markHubSpotSyncMockBlocked,
    markHubSpotSyncReady: repository.markHubSpotSyncReady,
    attemptHubSpotRealSync: repository.attemptHubSpotRealSync,
    updateOpenClawEnvironmentProfileStatus: repository.updateOpenClawEnvironmentProfileStatus,
    recordOpenClawDetectionAudit: repository.recordOpenClawDetectionAudit,
    recordOpenClawDryRunAudit: repository.recordOpenClawDryRunAudit,
    markDraftNeedsRevision: repository.markDraftNeedsRevision,
    skipApprovalWorkspaceItem: repository.skipApprovalWorkspaceItem,
    addReviewerNotes: repository.addReviewerNotes,
    createHubSpotManualHandoffCard: repository.createHubSpotManualHandoffCard,
    markHubSpotHandoffCopied: repository.markHubSpotHandoffCopied,
    markHubSpotHandoffCopyBlockCopied: repository.markHubSpotHandoffCopyBlockCopied,
    markHubSpotHandoffManuallyEntered: repository.markHubSpotHandoffManuallyEntered,
    skipHubSpotHandoff: repository.skipHubSpotHandoff,
    createManualEmailSendRecordFromWorkspaceItem: repository.createManualEmailSendRecordFromWorkspaceItem,
    markEmailDraftCopied: repository.markEmailDraftCopied,
    markEmailDraftExported: repository.markEmailDraftExported,
    markEmailManuallySent: repository.markEmailManuallySent,
    skipManualEmailSend: repository.skipManualEmailSend,
    createFollowUpAfterManualSend: repository.createFollowUpAfterManualSend,
    addActivityTimelineItem: repository.addActivityTimelineItem
  };
}

export type AutomationHubStore = ReturnType<typeof createAutomationHubStore>;

export const automationHubStore = createAutomationHubStore();
