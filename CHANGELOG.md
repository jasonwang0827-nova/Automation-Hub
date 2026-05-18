# Changelog

## 2026-05-17

### Gmail API Read-only Real Test Scaffold

- Added local Gmail read-only OAuth and fetch scripts:
  - `scripts/gmail-readonly-auth.mjs`
  - `scripts/gmail-readonly-fetch.mjs`
- Added npm commands:
  - `npm run gmail:auth`
  - `npm run gmail:fetch`
- Added read-only Gmail data bridge:
  - `src/data/gmailReadOnlyMessages.ts`
- Connected Gmail read-only fetched messages into the existing Matched Emails mock/storage data path.
- Added `secrets/` to `.gitignore` so OAuth credentials and tokens are not committed.
- Added docs:
  - `docs/GMAIL_READONLY_REAL_TEST.md`
  - `docs/SYSTEM_FUNCTION_MANUAL.md`
  - `docs/OPENCLAW_EXECUTION_SOP.md`

### Gmail Read-only Safety

- OAuth scope is limited to `https://www.googleapis.com/auth/gmail.readonly`.
- Forbidden scopes are not used:
  - `gmail.send`
  - `gmail.modify`
  - `mail.google.com`
- Fetch script does not send, modify, delete, mark read/unread, auto-reply, write HubSpot, or trigger OpenClaw customer contact.
- Gmail token remains local under `secrets/gmail-token.json`.

### MVP Trial Readiness Docs

- Added `docs/MVP_TRIAL_GUIDE.md` with the daily MVP trial workflow:
  - Dashboard review
  - read-only mail fetch
  - Matched Emails to Lead Inbox
  - `email_analysis` task flow
  - dry-run analysis
  - reply draft generation
  - Email Approval Workspace review
  - HubSpot Manual Handoff
  - manual copy to HubSpot
  - manual copy/export to Gmail or Outlook
  - local `manually_sent` marking
  - follow-up task review
- Added `docs/MVP_SAFETY_CHECKLIST.md` for pre-trial safety confirmation:
  - email send disabled
  - HubSpot write disabled
  - OpenClaw real execution disabled
  - database persistence disabled
  - high-risk approval required
  - Activity Timeline enabled
- Updated `docs/ROADMAP.md` to mark Phase 0-29 complete and MVP Trial Started.
- Added future backlog items for database persistence, real Gmail read-only, optional approved send API, optional HubSpot API, deployment, and permissions.

### MVP Trial Safety

- Documentation-only update.
- No feature code changed.
- No UI changed.
- No API integration added.
- Safety rules remain unchanged.

### Phase 29 Manual Email Approval Send / Export

- Added manual email send domain types:
  - `ManualEmailSendStatus`
  - `ManualEmailSendRecord`
  - `EmailDraftCopyBlock`
  - `EmailDraftExportBlock`
- Added repository and store methods for:
  - creating manual email send records from approved workspace items
  - marking drafts copied
  - marking drafts exported
  - marking email manually sent as local state
  - skipping manual send
  - creating post-send follow-up tasks
  - reading manual send queue summaries
- Expanded `emailIntelligenceService` with manual send preparation, copy/export, local sent marking, and follow-up creation.
- Updated `邮件审核工作台` with:
  - reviewer queue filters
  - manual send section
  - copy/export controls
  - local manually-sent confirmation
  - post-send follow-up creation
- Updated Dashboard with manual send queue summaries.
- Added Activity Timeline actions:
  - `manual_email_send_record_created`
  - `manual_email_draft_copied`
  - `manual_email_draft_exported`
  - `manual_email_marked_sent`
  - `manual_email_send_skipped`
  - `post_send_follow_up_created`
- Added tests:
  - `src/tests/manualEmailSendRecord.test.ts`
  - `src/tests/manualEmailSendSafety.test.ts`
  - `src/tests/manualEmailExport.test.ts`
  - `src/tests/manualEmailFollowUp.test.ts`
  - `src/tests/emailApprovalQueueFilters.test.ts`
  - `src/tests/manualEmailSendUi.test.ts`

### Phase 29 Safety

- No Gmail Send API or Outlook Send API was added.
- No automatic email sending or automatic reply was added.
- Copy/export actions keep `real_email_sent=false`.
- `manually_sent` is local user-confirmed status only.
- Pending-review and high-risk items cannot create manual send records.
- No HubSpot API/write/token flow was added.

### Phase 28 Email Approval Workspace + HubSpot Manual Handoff

- Added Email Approval Workspace domain types:
  - `EmailApprovalWorkspaceItem`
  - `EmailApprovalStatus`
  - `HubSpotManualHandoffCard`
  - `HubSpotManualHandoffStatus`
  - `ManualHandoffCopyBlock`
- Added repository and store methods for:
  - creating workspace items from email analysis
  - marking drafts `needs_revision`
  - approving low-risk drafts as `approved_for_manual_send`
  - skipping review items
  - adding reviewer notes
  - creating HubSpot manual handoff cards
  - copying Contact / Company / Note / Task / Deal blocks
  - marking manual HubSpot handoff as entered or skipped
- Expanded `emailIntelligenceService` with approval workspace and manual handoff operations.
- Added the `邮件审核工作台` page that combines Source Email, Customer Candidate, Lead Inbox, Email Analysis, Reply Draft, Follow-up Task, and HubSpot Manual Handoff Card.
- Updated AI Draft Review with workspace join/status display.
- Updated Dashboard with email approval and manual HubSpot handoff summary counts.
- Added Activity Timeline actions for approval workspace and manual handoff actions.
- Added tests:
  - `src/tests/emailApprovalWorkspace.test.ts`
  - `src/tests/emailApprovalSafety.test.ts`
  - `src/tests/hubSpotManualHandoff.test.ts`
  - `src/tests/hubSpotManualHandoffCopyBlocks.test.ts`
  - `src/tests/emailApprovalWorkspaceUi.test.ts`

### Phase 28 Safety

- HubSpot is manual handoff only.
- No HubSpot API integration, dry-run sync, controlled write, or token flow was added.
- No email sending or automatic reply was added.
- `approved_for_manual_send` is a local manual approval state, not `sent`.
- High-risk drafts remain blocked from direct manual-send approval.

### Phase 27 Email Analysis Routing + Draft Generation

- Added Email Analysis domain types:
  - `EmailAnalysisResult`
  - `EmailAnalysisSummary`
  - `EmailAnalysisSuggestedAction`
  - `EmailReplyDraftSource`
  - `EmailFollowUpRecommendation`
- Added repository and store methods for:
  - pending `email_analysis` task reads
  - routing `email_analysis` tasks to `nova`
  - mock controlled dry-run analysis
  - creating `EmailAnalysisResult`
  - creating pending-review reply drafts
  - creating follow-up tasks
- Expanded `emailIntelligenceService` with:
  - `getPendingEmailAnalysisTasks()`
  - `routePendingEmailAnalysisTask(taskId)`
  - `analyzeEmailTaskWithControlledDryRun(taskId, profileId)`
  - `generateEmailAnalysisResult(taskId, openClawResult)`
  - `generateReplyDraftFromAnalysis(analysisId)`
  - `generateFollowUpFromAnalysis(analysisId)`
  - `processEmailAnalysisTaskEndToEnd(taskId, profileId)`
- Updated UI:
  - Automation Tasks now shows email analysis actions for nova routing, dry-run, analysis result, draft, and follow-up generation.
  - Matched Emails and Lead Inbox show analysis/draft/follow-up status.
  - AI Draft Review shows email-analysis source and summary.
  - Follow-up Tasks shows email-analysis source.
  - Dashboard shows pending/completed email analysis, high-risk drafts, and open follow-up counts.
- Added Activity Timeline actions:
  - `email_analysis_task_routed`
  - `email_analysis_dry_run_started`
  - `email_analysis_dry_run_completed`
  - `email_analysis_dry_run_blocked`
  - `email_analysis_result_created`
  - `email_reply_draft_created`
  - `email_follow_up_task_created`
  - `email_analysis_high_risk_requires_review`
- Added tests:
  - `src/tests/emailAnalysisRouting.test.ts`
  - `src/tests/emailAnalysisControlledDryRun.test.ts`
  - `src/tests/emailAnalysisResult.test.ts`
  - `src/tests/emailReplyDraftGeneration.test.ts`
  - `src/tests/emailFollowUpGeneration.test.ts`
  - `src/tests/emailAnalysisSafety.test.ts`
  - `src/tests/emailAnalysisUi.test.ts`

### Phase 27 Safety

- Email analysis remains mock/controlled-dry-run only.
- Generated drafts remain `pending_review`.
- High-risk drafts require human approval and cannot auto-approve.
- No email sending, automatic reply, HubSpot write, real OpenClaw execution, or real database persistence was added.

### Phase 26 Email Intake to Lead Inbox Mapping

- Added Email Intake domain types:
  - `EmailIntakeRule`
  - `EmailIntakeMatchResult`
  - `EmailToLeadMappingResult`
  - `CustomerCandidate`
  - `EmailIntakeProcessingLog`
- Added mock Email Intake rules:
  - wholesale / price list / quote
  - PO / purchase order / reorder
  - complaint / wrong item / missing item / refund / replacement / payment / inventory / discount
  - tracking / shipment / shipping
  - sample / product test
- Added repository and store methods for:
  - reading email intake rules
  - reading customer candidates
  - reading processing logs
  - creating customer candidates
  - creating Lead Inbox items from email
  - creating `email_analysis` automation tasks
  - processing email mappings through the service boundary
- Expanded `emailIntelligenceService` with:
  - `matchEmailIntakeRules(emailMessage)`
  - `detectEmailRisk(emailMessage)`
  - `extractCustomerCandidate(emailMessage)`
  - `mapEmailToLeadInbox(emailMessageId)`
  - `createEmailAnalysisAutomationTask(emailMessageId, leadInboxItemId)`
  - `processReadOnlyFetchedEmails(accountId)`
- Updated UI:
  - Matched Emails actions for processing emails to Lead Inbox and viewing rules/candidates.
  - Lead Inbox email source, matched rule, keywords, and customer candidate metadata.
  - Lead Review source email and customer candidate metadata.
  - Dashboard unprocessed email, mapped Lead Inbox, high-risk email, and pending `email_analysis` summaries.
- Added Activity Timeline actions:
  - `email_intake_rule_matched`
  - `email_intake_no_rule_matched`
  - `email_to_lead_mapping_started`
  - `email_to_lead_mapping_completed`
  - `email_to_lead_mapping_blocked`
  - `customer_candidate_created`
  - `lead_inbox_item_created_from_email`
  - `email_analysis_task_created`
  - `high_risk_email_flagged`
- Added tests:
  - `src/tests/emailIntakeRules.test.ts`
  - `src/tests/emailToLeadMapping.test.ts`
  - `src/tests/customerCandidateExtraction.test.ts`
  - `src/tests/emailAnalysisTaskCreation.test.ts`
  - `src/tests/emailIntakeSafety.test.ts`
  - `src/tests/emailIntakeUi.test.ts`

### Phase 26 Safety

- Email mapping remains inbound/read-only and mock-only.
- No email sending or automatic reply was added.
- No HubSpot write was added.
- No OpenClaw direct customer contact was added.
- High-risk email remains human-approval-gated.

### Phase 25 Multi Mailbox + Gmail/Outlook Read-only Foundation

- Added read-only mailbox domain types:
  - `MailAccountProfile`
  - `MailAccountProvider`
  - `MailReadOnlyStatus`
  - `MailFetchLog`
  - `MailMessageFetchResult`
  - `MailDedupeResult`
- Added mock mailbox profiles:
  - `Cyberskin Sales Gmail`
  - `Client Demo Outlook`
  - `Mock Support Inbox`
- Extended Email adapter contracts with read-only methods:
  - `validateReadOnlyCapability(accountId)`
  - `fetchMessagesReadOnly(accountId, options)`
  - `getLastFetchStatus(accountId)`
  - `attemptSendEmailBlocked(payload)`
- Updated `mockEmailAdapter` to return mock inbound messages only and to block all send attempts.
- Added repository support for:
  - `getMailAccountProfiles()`
  - `getMailAccountProfile(accountId)`
  - `getActiveReadOnlyMailAccounts()`
  - `getMailFetchLogs()`
  - `recordMailFetchLog(payload)`
  - `saveFetchedEmailMessages(accountId, messages)`
  - `dedupeEmailMessages(messages)`
  - `getEmailMessagesByAccount(accountId)`
- Added `src/services/mailReadOnlyService.ts` for preflight, read-only fetch, dedupe, save, summary, and blocked-send behavior.
- Updated Mail Accounts, Matched Emails, System Health, and Dashboard UI with read-only mailbox status and fetch summaries.
- Added Activity Timeline actions:
  - `mail_read_only_preflight_started`
  - `mail_read_only_preflight_blocked`
  - `mail_read_only_preflight_passed`
  - `mail_fetch_read_only_started`
  - `mail_fetch_read_only_completed`
  - `mail_fetch_read_only_failed`
  - `mail_fetch_deduped`
  - `mail_messages_saved`
  - `mail_send_attempt_blocked`
- Added tests:
  - `src/tests/mailAccountProfile.test.ts`
  - `src/tests/mailReadOnlyAdapter.test.ts`
  - `src/tests/mailReadOnlyService.test.ts`
  - `src/tests/mailDedupe.test.ts`
  - `src/tests/mailReadOnlyUi.test.ts`
  - `src/tests/mailSendBlocked.test.ts`

### Phase 25 Safety

- Real Gmail, Outlook, and IMAP APIs remain disconnected.
- Email sending and automatic replies remain blocked.
- HubSpot writes remain blocked.
- OpenClaw cannot reply to customers directly.
- Database persistence remains disabled.
- `enableRealEmailSend` remains false.

### Phase 24 OpenClaw Controlled Dry-run Execution

- Added `src/services/openClawControlledDryRunService.ts`.
- Added controlled dry-run methods:
  - `runControlledDryRun(taskId, profileId)`
  - `validateControlledDryRunPreflight(taskId, profileId)`
  - `writeControlledDryRunPayload(taskId, profileId)`
  - `executeControlledDryRunWrapper(taskId, profileId)`
  - `persistControlledDryRunResult(taskId, profileId, result)`
  - `getControlledDryRunSummary(taskId)`
- Added preflight blocking for missing task, missing profile, inactive profile, disabled dry-run, dangerous real execution profile, real OpenClaw feature flag, unsafe payload safety flags, high-risk tasks, and human-approval-required tasks.
- Added controlled dry-run result persistence into `automation_tasks.result_json`.
- Added controlled dry-run artifact registration with `profile_id` and `task_id`.
- Added profile dry-run audit record writes.
- Updated OpenClaw Preview with `运行 Controlled Dry-run`.
- Updated Automation Tasks with `Controlled dry-run`.
- Updated System Health and Dashboard with recent controlled dry-run status and blocked reason summaries.
- Added Activity Timeline actions:
  - `openclaw_controlled_dry_run_preflight_started`
  - `openclaw_controlled_dry_run_preflight_blocked`
  - `openclaw_controlled_dry_run_preflight_passed`
  - `openclaw_controlled_dry_run_started`
  - `openclaw_controlled_dry_run_completed`
  - `openclaw_controlled_dry_run_failed`
  - `openclaw_controlled_dry_run_blocked`
  - `openclaw_controlled_dry_run_result_persisted`
- Added tests:
  - `src/tests/openClawControlledDryRunService.test.ts`
  - `src/tests/openClawControlledDryRunPreflight.test.ts`
  - `src/tests/openClawControlledDryRunSafety.test.ts`
  - `src/tests/openClawControlledDryRunArtifact.test.ts`
  - `src/tests/openClawControlledDryRunUi.test.ts`

### Phase 24 Safety

- Controlled dry-run remains dry-run wrapper only.
- High-risk and human-approval-required tasks are blocked from automatic controlled dry-run execution.
- Real OpenClaw task and agent execution remain disabled.
- Real email sending, HubSpot writing, social operations, and database persistence remain disabled.
- `enableRealOpenClawExecution` remains false.

### Phase 23 OpenClaw Environment Profile + Detection Persistence

- Added OpenClaw environment profile and audit types:
  - `OpenClawEnvironmentProfile`
  - `OpenClawEnvironmentProfileStatus`
  - `OpenClawDetectionAuditRecord`
  - `OpenClawDryRunAuditRecord`
- Added mock profiles:
  - `Nova Local`
  - `Nina Local`
  - `Automation Hub Local`
- Added repository reads:
  - `getOpenClawEnvironmentProfiles()`
  - `getOpenClawEnvironmentProfile(profileId)`
  - `getActiveOpenClawEnvironmentProfiles()`
  - `getOpenClawDetectionAuditRecords()`
  - `getOpenClawDryRunAuditRecords()`
- Added repository mock mutations:
  - `updateOpenClawEnvironmentProfileStatus(profileId, status)`
  - `recordOpenClawDetectionAudit(profileId, detectionResult)`
  - `recordOpenClawDryRunAudit(profileId, dryRunResult)`
- Added profile detection methods:
  - `detectOpenClawProfile(profileId)`
  - `auditOpenClawProfile(profileId)`
  - `getLastProfileDetection(profileId)`
- Associated dry-run artifacts with optional `profile_id`.
- Added profile metadata to OpenClaw task preview payload/result metadata.
- Added System Health OpenClaw environment profile section.
- Added OpenClaw Preview profile selection.
- Added Dashboard profile summary.
- Added Activity Timeline actions:
  - `openclaw_profile_detection_started`
  - `openclaw_profile_detection_completed`
  - `openclaw_profile_detection_failed`
  - `openclaw_profile_status_updated`
  - `openclaw_profile_dry_run_audit_recorded`
- Added tests:
  - `src/tests/openClawEnvironmentProfile.test.ts`
  - `src/tests/openClawProfileDetection.test.ts`
  - `src/tests/openClawProfileDryRunAudit.test.ts`
  - `src/tests/systemHealthOpenClawProfiles.test.ts`
  - `src/tests/dashboardOpenClawProfiles.test.ts`

### Phase 23 Safety

- Profiles keep `real_execution_enabled=false`.
- Profiles keep `safe_detection_only=true`.
- Profile detection remains safe detection only.
- Real OpenClaw task and agent execution remain disabled.
- Real email sending, HubSpot writing, social operations, and database persistence remain disabled.
- `enableRealOpenClawExecution` remains false.

### Phase 22 OpenClaw CLI Capability Detection

- Added OpenClaw capability detection types:
  - `OpenClawCliCapabilityStatus`
  - `OpenClawWorkspaceStatus`
  - `OpenClawAgentWorkspaceStatus`
  - `OpenClawCliDetectionResult`
- Added `src/services/openClawCapabilityService.ts`.
- Added safe detection methods:
  - `detectOpenClawCommand()`
  - `detectOpenClawVersion()`
  - `detectWorkspacePath(path)`
  - `detectAgentWorkspace(agentName, workspacePath)`
  - `detectOpenClawCapabilities()`
  - `auditOpenClawCapabilities()`
- Limited detection commands to `which openclaw`, `openclaw --version`, and `openclaw version`.
- Added safety helpers that reject run, task, login, send, HubSpot, social, and real agent execution command forms.
- Added System Health UI for OpenClaw CLI capability detection.
- Added Dashboard summary for OpenClaw CLI, Nova workspace, Nina workspace, and latest detection time.
- Added Activity Timeline actions:
  - `openclaw_cli_capability_detection_started`
  - `openclaw_cli_capability_detection_completed`
  - `openclaw_cli_capability_detection_failed`
  - `openclaw_workspace_detection_completed`
- Added tests:
  - `src/tests/openClawCapabilityDetection.test.ts`
  - `src/tests/openClawCapabilitySafety.test.ts`
  - `src/tests/systemHealthOpenClawCapability.test.ts`
  - `src/tests/dashboardOpenClawCapabilitySummary.test.ts`

### Phase 22 Safety

- Capability detection is environment inspection only.
- Real OpenClaw task execution remains disabled.
- Real OpenClaw agent execution remains disabled.
- Real email sending remains disabled.
- Real HubSpot writing remains disabled.
- Real WhatsApp and social operations remain disabled.
- Database persistence remains disabled.
- `enableRealOpenClawExecution` remains false.

### Phase 21 CLI Dry-run Artifact Registry

- Added OpenClaw dry-run artifact types:
  - `OpenClawDryRunArtifact`
  - `OpenClawDryRunArtifactRegistry`
  - `OpenClawDryRunCleanupResult`
- Added `src/services/openClawArtifactRegistryService.ts`.
- Registered dry-run artifacts after CLI payload writes and wrapper runs.
- Added artifact registry methods:
  - `registerDryRunArtifact(payload)`
  - `getDryRunArtifacts()`
  - `getRecentDryRunArtifacts(limit)`
  - `getDryRunArtifactByTaskId(taskId)`
  - `cleanupOldDryRunArtifacts(options)`
  - `getArtifactRegistrySummary()`
- Added safe cleanup with default retention of 20 artifacts.
- Cleanup only allows `.openclaw-dry-run/*.input.json` and `.openclaw-dry-run/*.result.json`.
- Cleanup blocks paths outside `.openclaw-dry-run` and unsupported file extensions.
- Added OpenClaw Preview section for recent dry-run files and safe cleanup action.
- Added System Health artifact summary.
- Added Activity Timeline actions:
  - `openclaw_dry_run_artifact_registered`
  - `openclaw_dry_run_artifact_cleanup_started`
  - `openclaw_dry_run_artifact_cleanup_completed`
  - `openclaw_dry_run_artifact_cleanup_blocked`
  - `openclaw_dry_run_artifact_cleanup_failed`
- Added tests:
  - `src/tests/openClawArtifactRegistry.test.ts`
  - `src/tests/openClawArtifactCleanup.test.ts`
  - `src/tests/openClawArtifactSafety.test.ts`
  - `src/tests/systemHealthArtifactSummary.test.ts`
  - `src/tests/openClawPreviewArtifacts.test.ts`

### Phase 21 Safety

- Real OpenClaw execution remains disabled.
- `enableRealOpenClawExecution` remains false.
- Real email sending remains disabled.
- Real HubSpot writing remains disabled.
- Real WhatsApp and social operations remain disabled.
- Database persistence remains disabled.
- Cleanup is restricted to `.openclaw-dry-run` `.input.json` and `.result.json` files only.

### Phase 20 CLI Dry-run Observability + System Health Integration

- Added CLI dry-run status types:
  - `OpenClawCliDryRunStatus`
  - `OpenClawCliDryRunSafetyCheck`
  - `OpenClawCliDryRunLastRun`
- Extended OpenClaw adapters with:
  - `getCliDryRunStatus()`
  - `getLastCliDryRunResult()`
  - `getLastCliDryRunFilePaths()`
  - `getLastSafetyCheck()`
- Added CLI dry-run status into `SystemHealthStatus`.
- Updated System Health with an `OpenClaw CLI Dry-run 状态` section.
- Updated Dashboard System Health Summary with:
  - OpenClaw CLI dry-run availability
  - latest dry-run status
  - latest safety check result
- Extended Activity Timeline filtering with `action`.
- Added Timeline quick filters:
  - OpenClaw dry-run
  - Dry-run blocked
  - Dry-run failed
  - Dry-run success
- Timeline rows now show dry-run metadata:
  - input file path
  - output file path
  - adapter mode
  - dry-run flag
  - real execution enabled state
  - safety check result
- Added tests:
  - `src/tests/openClawCliDryRunStatus.test.ts`
  - `src/tests/systemHealthCliDryRun.test.ts`
  - `src/tests/activityTimelineDryRunFilters.test.ts`
  - `src/tests/dashboardCliDryRunSummary.test.ts`

### Phase 20 Safety

- Real OpenClaw execution remains disabled.
- `enableRealOpenClawExecution` remains false.
- Real email sending remains disabled.
- Real HubSpot writing remains disabled.
- Real WhatsApp and social operations remain disabled.
- Database persistence remains disabled.
- Observability displays paths and summary metadata only; it does not execute external operations.

### Phase 19 OpenClaw CLI Dry-run Adapter

- Added `src/adapters/openClawCliDryRunAdapter.ts`.
- Added `scripts/openclaw-dry-run-wrapper.ts`.
- Added `enableOpenClawCliDryRun = true` while keeping all real execution feature flags disabled.
- Extended `OpenClawTaskSafety` with required CLI dry-run safety flags:
  - `allow_send_email: false`
  - `allow_hubspot_update: false`
  - `allow_external_command: false`
  - `allow_auto_reply: false`
  - `require_human_approval: true`
- Updated `createOpenClawAdapter("dry_run")` to return the CLI dry-run adapter.
- Kept `DEFAULT_ENVIRONMENT_MODE = "mock"`.
- Added local payload/result file support under `.openclaw-dry-run`.
- Added wrapper safety validation. Unsafe payloads return `OpenClawTaskResult.status = "blocked"`.
- Updated OpenClaw Preview with:
  - Generate CLI dry-run payload file
  - Run CLI dry-run wrapper
  - View dry-run adapter result
  - input/output JSON file paths
  - adapter mode
  - dry-run status
  - safety check result
- Added Activity Timeline actions:
  - `openclaw_cli_dry_run_payload_written`
  - `openclaw_cli_dry_run_started`
  - `openclaw_cli_dry_run_completed`
  - `openclaw_cli_dry_run_blocked`
  - `openclaw_cli_dry_run_failed`
- Added tests:
  - `src/tests/openClawCliDryRunAdapter.test.ts`
  - `src/tests/openClawDryRunWrapper.test.ts`
  - `src/tests/openClawCliDryRunSafety.test.ts`

### Phase 19 Safety

- The CLI dry-run wrapper does not call the real `openclaw` command.
- Real shell execution remains blocked.
- Real email sending remains disabled.
- Real HubSpot writing remains disabled.
- Real WhatsApp and social operations remain disabled.
- Database persistence remains disabled.
- No real mode was added.
- Real OpenClaw execution feature flag remains disabled.

### Phase 18 OpenClaw Preview Interaction + Dry-run Adapter Foundation

- Added selected OpenClaw preview task state to `src/store/automationHubStore.ts`:
  - `selectedOpenClawPreviewTaskId`
  - `setSelectedOpenClawPreviewTaskId(taskId)`
  - `getSelectedOpenClawPreviewTaskId()`
  - `getSelectedOpenClawTaskPreview()`
- Updated `src/pages/openClawPreviewPage.ts` so selecting a different automation task dynamically updates:
  - Payload JSON
  - Validation result
  - Dry-run Result JSON
  - Safety Summary
- Added OpenClaw dry-run foundation methods to `src/adapters/types.ts`:
  - `executeTaskDryRun(payload)`
  - `validateDryRunCapability()`
  - `getOpenClawAdapterMode()`
  - `getDryRunBoundaryStatus()`
- Updated `src/adapters/mockOpenClawAdapter.ts` and `src/adapters/factory.ts` to report dry-run boundaries while keeping real OpenClaw execution disabled.
- Extended `src/services/openClawContractService.ts` with `auditOpenClawDryRunPreview(taskId)`.
- Preview actions now write `openclaw_task_preview` Activity Timeline entries.
- Dry-run result actions now write `openclaw_dry_run_preview` Activity Timeline entries.
- Added tests:
  - `src/tests/openClawPreviewSelection.test.ts`
  - `src/tests/openClawDryRunFoundation.test.ts`
  - `src/tests/openClawPreviewTimeline.test.ts`

### Phase 18 Safety

- No real OpenClaw commands are executed.
- Real email sending remains disabled.
- Real HubSpot writing remains disabled.
- Real social platform integrations remain disabled.
- Database persistence remains disabled.
- Direct HubSpot update from OpenClaw remains blocked.
- External command execution remains blocked.

### Phase 17 OpenClaw Task Payload / Result Preview UI

- Added `src/pages/openClawPreviewPage.ts` as a Chinese OpenClaw Task Preview page.
- Added navigation entry `OpenClaw 任务预览`.
- Added `src/components/jsonViewer.ts` for formatted payload/result/validation JSON display.
- Extended `src/services/openClawContractService.ts` with preview helpers:
  - `getOpenClawTaskPreview(taskId)`
  - `getOpenClawDryRunPreview(taskId)`
  - `validateTaskPayloadPreview(taskId)`
  - `auditOpenClawTaskPreview(taskId)`
- Extended `src/store/automationHubStore.ts` with OpenClaw preview methods and per-page feedback for `openclaw-preview`.
- Preview generation writes `openclaw_task_preview` Activity Timeline audit entries.
- The preview page displays:
  - Automation Task list
  - Payload JSON
  - Dry-run Result JSON
  - Payload validation result
  - Safety summary
  - Mock boundary status
- Added tests:
  - `src/tests/openClawPreviewPage.test.ts`
  - `src/tests/openClawTaskPreviewService.test.ts`
  - `src/tests/jsonViewer.test.ts`
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 17 Safety

- Real OpenClaw execution remains disabled.
- Real email sending remains disabled.
- Real HubSpot writing remains disabled.
- Database persistence remains disabled.
- Direct HubSpot update from OpenClaw remains blocked.
- External command execution remains blocked.
- Dry-run results are mock contract previews only.

### Phase 16 OpenClaw Task JSON Contract + Dashboard Health Summary

- Added OpenClaw JSON contract types in `src/types/openClawContract.ts`:
  - `OpenClawTaskPayload`
  - `OpenClawTaskContext`
  - `OpenClawTaskSafety`
  - `OpenClawTaskTarget`
  - `OpenClawTaskInstruction`
  - `OpenClawTaskResult`
  - `OpenClawTaskError`
  - `OpenClawBlockedResult`
  - `OpenClawAgentCapability`
- Added `src/services/openClawContractService.ts` with payload/result builders and validators.
- Updated `src/adapters/types.ts` and `src/adapters/mockOpenClawAdapter.ts` so mock OpenClaw execution accepts `OpenClawTaskPayload` and returns `OpenClawTaskResult`.
- Added dry-run OpenClaw result support while keeping real OpenClaw execution disabled.
- Updated `src/services/taskRouterService.ts` to build OpenClaw payloads before mock task completion.
- Updated task completion timeline metadata with task id, agent name, task type, result status, risk level, and human approval state.
- Updated Dashboard with System Health summary:
  - environment mode
  - current safe state
  - real email send disabled
  - real HubSpot sync disabled
  - real OpenClaw execution disabled
  - database persistence disabled
  - latest `system_health_audit` result
- Added tests:
  - `src/tests/openClawContract.test.ts`
  - `src/tests/openClawContractService.test.ts`
  - `src/tests/mockOpenClawContractAdapter.test.ts`
  - `src/tests/dashboardHealthSummary.test.ts`
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 16 Safety

- No real OpenClaw commands are executed.
- Direct HubSpot update from OpenClaw remains blocked.
- External command execution remains blocked.
- High-risk task payloads require human approval.
- OpenClaw task results are stored only in Automation Hub mock task state.

### Phase 15 System Health + Environment Audit View

- Added System Health domain types in `src/types/domain.ts`:
  - `SystemHealthStatus`
  - `FeatureFlagStatus`
  - `AdapterModeStatus`
  - `RepositoryModeStatus`
- Added `src/services/systemHealthService.ts` with:
  - `getSystemHealthStatus()`
  - `getDisabledRealOperations()`
  - `getEnabledMockBoundaries()`
  - `auditSystemHealth()`
- Added `src/pages/systemHealthPage.ts` as a Chinese System Health audit view.
- Added System Health navigation in `src/main.ts`.
- Added System Health per-page feedback in `src/store/automationHubStore.ts`.
- Extended Activity Timeline entity typing with `system`.
- `auditSystemHealth()` now writes Activity Timeline metadata for:
  - environment mode
  - real operation status
  - disabled real operations
  - enabled feature flags
  - adapter modes
- Updated Settings / Rules to clarify that environment state lives in System Health while Settings / Rules owns business rules and routing policy.
- Added tests:
  - `src/tests/systemHealthService.test.ts`
  - `src/tests/systemHealthPage.test.ts`
  - `src/tests/environmentAuditTimeline.test.ts`
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 15 Safety

- Real operations remain disabled.
- Database persistence remains disabled.
- Real email sending remains disabled.
- Real HubSpot sync remains disabled.
- Real OpenClaw execution remains disabled.
- Dangerous future feature flag configurations are marked blocked, high-risk, and requiring human approval.

### Phase 14 Repository / Adapter Factory + Environment Mode

- Added environment mode config in `src/config/environment.ts`:
  - `EnvironmentMode = "mock" | "dry_run" | "real_disabled"`
  - `DEFAULT_ENVIRONMENT_MODE = "mock"`
- Added feature flags in `src/config/featureFlags.ts` with all real integration flags disabled by default.
- Added repository factory in `src/repositories/factory.ts`:
  - `mock` returns the mock repository.
  - `dry_run` returns a mock-backed repository with dry-run boundary metadata.
  - `real_disabled` returns a mock-backed repository with real integrations reported disabled.
- Added adapter factory in `src/adapters/factory.ts`:
  - `createEmailAdapter(mode)`
  - `createOpenClawAdapter(mode)`
  - `createHubSpotAdapter(mode)`
- Added adapter `mode` metadata while keeping all mock adapter unsafe operations blocked.
- Updated `src/store/automationHubStore.ts` to create repositories and adapters through factories.
- Upgraded Settings / Rules integration boundary UI to show:
  - Current environment mode
  - Real integration feature flags
  - Mock boundary status
  - Adapter modes
  - Integration health
- Added tests:
  - `src/tests/environmentMode.test.ts`
  - `src/tests/featureFlags.test.ts`
  - `src/tests/repositoryFactory.test.ts`
  - `src/tests/adapterFactory.test.ts`
  - `src/tests/integrationBoundaryUi.test.ts`
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 14 Safety

- No real execution mode was added.
- Real Gmail, Outlook, IMAP, HubSpot, OpenClaw, social, and database operations remain disabled.
- Dry-run mode is a placeholder backed by mock repository and mock adapters.
- Real-disabled mode reports disabled boundaries and still blocks unsafe external operations.
- No automatic email sending was added.

### Phase 13 Repository Capability Split

- Split the repository contract into capability interfaces in `src/repositories/types.ts`:
  - `AutomationHubReadRepository`
  - `AutomationHubMutationRepository`
  - `AutomationHubAuditRepository`
  - `AutomationHubQueryRepository`
  - `AutomationHubIntegrationRepository`
- Kept `AutomationHubRepository` as the composed repository type so existing services and store imports remain compatible.
- Added mock read coverage for Lead Inbox items, AI analysis results, and order signals.
- Added mock query capabilities:
  - `getQualifiedLeads()`
  - `getPendingReviewDrafts()`
  - `getBlockedTasks()`
  - `getHighRiskItems()`
  - `getPendingHubSpotSyncItems()`
  - `getOpenFollowUpTasks()`
- Added mock integration boundary APIs:
  - `getIntegrationHealth()`
  - `getMockBoundaryStatus()`
  - `getAdapterModes()`
- Updated `src/repositories/mockAutomationHubRepository.ts` to implement the composed capability repository while preserving in-memory mock behavior, workflow guards, Activity Timeline writes, and `MutationResult<T>`.
- Updated store and service reads to use query/read capabilities where appropriate.
- Updated `src/repositories/contracts.ts` and `docs/REPOSITORY_CONTRACTS.md` to describe capability responsibilities.
- Added tests:
  - `src/tests/repositoryCapabilitySplit.test.ts`
  - `src/tests/repositoryQueryCapabilities.test.ts`
  - `src/tests/integrationRepository.test.ts`
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 13 Safety

- Integration status remains mock, disabled, or dry-run only.
- No real database, Gmail, Outlook, IMAP, HubSpot, OpenClaw, WhatsApp, or social API access was added.
- No automatic email sending was added.
- Mutation guard behavior and blocked Activity Timeline logging remain in force.

### Phase 12 Activity Timeline Audit View

- Expanded `ActivityTimelineItem` in `src/types/domain.ts` with audit metadata:
  - `entity_label`
  - `result: success / blocked / failed / info`
  - `riskLevel`
  - `requiresHumanApproval`
  - `agent_name`
  - `policy_id`
  - `task_id`
  - `lead_id`
  - `customer_id`
  - `email_message_id`
  - `draft_id`
  - `sync_log_id`
  - `metadata_json`
- Added timeline query and summary APIs to the repository:
  - `getActivityTimelineItems(filter?)`
  - `getActivityTimelineSummary(filter?)`
- Added store filter state:
  - `activityTimelineFilters`
  - `setActivityTimelineFilter(key, value)`
  - `clearActivityTimelineFilters()`
- Upgraded `src/pages/activityTimelinePage.ts` into a Chinese audit view with summary cards, filter buttons, and a detailed audit table.
- Added filters for entity type, result, blockedBy, risk level, human approval, actor type, agent, search, and ID-related fields at repository level.
- Supplemented high-risk blocked policy timeline entries with risk and human approval metadata.
- Added tests:
  - `src/tests/activityTimelineAudit.test.ts`
  - `src/tests/activityTimelineFilters.test.ts`
  - `src/tests/activityTimelineSummary.test.ts`
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 12 Safety

- Activity Timeline remains a mock in-memory audit view.
- Audit filters do not call real Gmail, Outlook, IMAP, HubSpot, OpenClaw, WhatsApp, social, or database APIs.
- High-risk blocked operations show reason, safety blockedBy, risk level, and human approval status.

### Phase 11 Routing Policy Management UI

- Added routing policy mutation methods to the repository contract:
  - `activateAgentRoutingPolicy(policyId)`
  - `deactivateAgentRoutingPolicy(policyId)`
  - `updateAgentRoutingPolicyApprovalFlag(policyId, requiresHumanApproval)`
  - `updateAgentRoutingPolicyRiskLimit(policyId, riskLevelLimit)`
  - `attemptEnableHighRiskAutoExecute(policyId)`
- Implemented all policy mutations in `src/repositories/mockAutomationHubRepository.ts` as in-memory mock changes.
- Added task router service policy management methods:
  - `getRoutingPolicies()`
  - `activatePolicy(policyId)`
  - `deactivatePolicy(policyId)`
  - `updatePolicyApprovalFlag(policyId, requiresHumanApproval)`
  - `updatePolicyRiskLimit(policyId, riskLevelLimit)`
  - `attemptEnableHighRiskAutoExecute(policyId)`
- Upgraded `src/pages/settingsRulesPage.ts` into a Chinese Settings / Rules management page with sections for:
  - Email monitor rules
  - Agent routing policies
  - Safety rules
  - Mock / Real API boundaries
- Added policy action buttons for activation, deactivation, human approval flag toggle, mock risk limit adjustment, fallback agent viewing, and high-risk auto-execution attempt.
- Added `settings-rules` per-page feedback support.
- Extended Activity Timeline entity typing with `agent_routing_policy`.
- Added tests:
  - `src/tests/routingPolicyManagement.test.ts`
  - `src/tests/settingsRulesPage.test.ts`
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 11 Safety

- High-risk auto-execution remains blocked with a safety MutationResult.
- Policy changes remain in-memory mock mutations and do not write a real database.
- Policy actions do not call Gmail, Outlook, IMAP, HubSpot, OpenClaw, WhatsApp, or social APIs.
- Policy mutations write Activity Timeline records.

### Phase 10 Configurable Agent Routing Policy + UI Polish

- Added `AgentRoutingPolicy` to `src/types/domain.ts`.
- Added mock `agent_routing_policies` in `src/data/mockData.ts`.
- Added repository/store access for routing policies.
- Replaced the hardcoded task-to-agent map in `src/services/taskRouterService.ts` with active policy lookup.
- Routing now checks:
  - `task_type`
  - `business_unit_id`
  - `client_id`
  - priority
  - `risk_level_limit`
  - policy status
  - agent status
  - agent capabilities
- Kept `allow_high_risk_auto_execute: false` for all current mock policies.
- Updated Automation Tasks UI to show matched policy, risk limit, high-risk auto-execution setting, result JSON, and latest blocked reason.
- Added tests for active policy routing, inactive policy ignore behavior, and missing active policy blocking.
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 10 Safety

- Missing active routing policy returns blocked MutationResult with `没有可用的 routing policy 处理该任务`.
- High-risk auto-execution remains disabled.
- Routing policies are mock in-memory data only; no real database, OpenClaw, HubSpot, email, or social integration was added.

### Phase 9 Agent Router Mock Execution

- Added mock Agent Router logic in `src/services/taskRouterService.ts`.
- Added deterministic task routing rules:
  - `email_analysis` -> `nova`
  - `reply_draft` -> `nova`
  - `lead_enrichment` -> `nina`
  - `customer_research` -> `nina`
  - `hubspot_sync_review` -> `hubspot-agent`
  - `social_lead_capture` -> `social-agent`
  - `weekly_report` -> `report-agent`
  - `whatsapp_followup` -> `whatsapp-agent`
- Added legacy mock aliases for existing task types such as `email_classification`, `draft_reply`, `lead_research`, `company_enrichment`, `social_signal_collection`, and `hubspot_sync_preparation`.
- Added capability, active status, business unit, and client-scope checks before assignment.
- Added mock task service methods:
  - `routeTask(taskId)`
  - `executeTaskMock(taskId)`
  - `completeTaskWithMockResult(taskId)`
- Updated `src/adapters/mockOpenClawAdapter.ts` with structured mock task execution results while keeping real external command execution blocked.
- Updated Automation Tasks UI with buttons for automatic assignment, mock execution, mock completion, and mock failure.
- Updated Automation Tasks UI to show assigned agent, task status, priority, risk, approval state, `result_json`, and last blocked reason.
- Extended mock data with Phase 9 task types and agents for routing coverage.
- Added tests:
  - `src/tests/agentRouting.test.ts`
  - `src/tests/mockTaskExecution.test.ts`
  - `src/tests/openClawBoundary.test.ts`
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 9 Safety

- High-risk or human-approval-required tasks cannot auto-execute and return: `高风险任务需要人工审批，不能自动执行`.
- Missing, inactive, capability-mismatched, business-unit-mismatched, or client-mismatched agents return blocked MutationResult feedback.
- OpenClaw mock execution writes only to Automation Hub mock task results and Activity Timeline.
- `mockOpenClawAdapter.executeExternalCommand()` and `mockOpenClawAdapter.directHubSpotUpdate()` remain blocked.

### Phase 8 Per-page Mutation Feedback + Repository Contract Design

- Added per-page feedback state to `src/store/automationHubStore.ts`:
  - `pageFeedback`
  - `setPageFeedback(pageKey, mutationResult)`
  - `getPageFeedback(pageKey)`
  - `clearPageFeedback(pageKey)`
- Updated `src/main.ts` so action handlers write `MutationResult` feedback to the active page instead of a single global result.
- Added per-page feedback rendering to:
  - `src/pages/leadInboxPage.ts`
  - `src/pages/leadReviewPage.ts`
  - `src/pages/mailAccountsPage.ts`
  - `src/pages/automationAgentsPage.ts`
  - `src/pages/automationTasksPage.ts`
  - `src/pages/aiDraftReviewPage.ts`
  - `src/pages/followUpTasksPage.ts`
  - `src/pages/hubSpotSyncQueuePage.ts`
- Added future repository contract definitions in `src/repositories/contracts.ts`.
- Added repository contract documentation in `docs/REPOSITORY_CONTRACTS.md`.
- Updated adapter contracts in `src/adapters/types.ts` with structured adapter results and dry-run support.
- Added adapter contract documentation in `docs/ADAPTER_CONTRACTS.md`.
- Updated mock email, OpenClaw, and HubSpot adapters to include `status: "blocked"` and `supportsDryRun: true`.
- Added tests:
  - `src/tests/pageFeedback.test.ts`
  - `src/tests/repositoryContracts.test.ts`
  - `src/tests/adapterContracts.test.ts`
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 8 Safety

- Page feedback now shows success, blocked, failed, reason, and high-risk human approval metadata directly on the page where the action occurred.
- Activity Timeline remains the audit log and is not replaced by UI feedback.
- Repository contracts require `MutationResult<T>`, workflow guards, blocked Activity Timeline entries, and HubSpot Sync Queue boundaries.
- Adapter contracts require structured results, mock/dry-run support, human-approved email send flow, HubSpot Sync Service boundary, and no direct OpenClaw-to-HubSpot updates.

### Phase 7 Unified MutationResult + UI Feedback

- Added shared mutation result typing in `src/types/mutation.ts`:
  - `MutationStatus`
  - `MutationResult<T>`
  - `mutationSuccess`
  - `mutationBlocked`
  - `mutationFailed`
- Updated repository mutation contracts in `src/repositories/types.ts` to return `MutationResult<T>`.
- Updated `src/repositories/mockAutomationHubRepository.ts` so lead, draft, automation task, follow-up, HubSpot sync, and Activity Timeline mutations return unified success, blocked, or failed results.
- Added mock-boundary `attemptHubSpotRealSync()` to prove real HubSpot sync is blocked in the current phase.
- Updated services to pass through mutation results without swallowing blocked reasons or safety metadata.
- Added Chinese operation feedback UI through `src/components/mutationFeedback.ts`.
- Updated `src/main.ts` to store the latest mutation result and render direct success, blocked, failed, and human-approval feedback.
- Added tests:
  - `src/tests/mutationResult.test.ts`
  - `src/tests/uiMutationFeedback.test.ts`
- Updated existing workflow/state/activity tests to assert `MutationResult<T>` behavior.
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 7 Safety

- Blocked repository mutations now return `reason`, `blockedBy`, and `timelineItem` directly.
- High-risk draft approval returns blocked with `requiresHumanApproval=true`.
- Real HubSpot sync attempts return blocked with `blockedBy="mock_boundary"`.
- UI no longer needs to infer blocked state only from Activity Timeline.

### Phase 6 Workflow State Machine + Transition Guard

- Added centralized workflow guard modules:
  - `src/workflows/transitionGuard.ts`
  - `src/workflows/leadWorkflow.ts`
  - `src/workflows/draftWorkflow.ts`
  - `src/workflows/taskWorkflow.ts`
  - `src/workflows/hubSpotSyncWorkflow.ts`
  - `src/workflows/followUpWorkflow.ts`
- Added `TransitionResult` with `allowed`, `reason`, `requiresHumanApproval`, `riskLevel`, and `blockedBy`.
- Updated mock repository mutations to call workflow guards before mutating lead, draft, task, HubSpot sync, and follow-up state.
- Added blocked transition Activity Timeline entries with action, entity, result, reason, and blockedBy.
- Updated Activity Timeline UI to show Chinese blocked transition reasons.
- Extended domain types for draft, follow-up, HubSpot sync, and Activity Timeline state metadata.
- Added workflow tests:
  - `src/tests/transitionGuard.test.ts`
  - `src/tests/leadWorkflow.test.ts`
  - `src/tests/draftWorkflow.test.ts`
  - `src/tests/taskWorkflow.test.ts`
  - `src/tests/hubSpotSyncWorkflow.test.ts`
  - `src/tests/followUpWorkflow.test.ts`
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 6 Safety

- Lead lifecycle rules now block invalid transitions such as `raw_lead -> customer` and `disqualified -> qualified_lead`.
- Draft lifecycle rules block `pending_review -> sent`, high-risk draft approval, and `real_sent`.
- Task lifecycle rules block invalid jumps such as `pending -> completed`.
- HubSpot sync rules block real `synced` success in the mock-only phase.
- Follow-up rules block rescheduling completed follow-ups.
- Blocked transitions are auditable in Activity Timeline.

### Phase 5 Mock Workflow Mutations + State Transition Tests

- Added mock repository mutation methods for lead review, duplicate marking, qualification, draft review, task routing, follow-up tasks, HubSpot sync queue state, and activity timeline writes.
- Added in-memory mock workflow state transitions only; no real database or external API writes were added.
- Added service methods for:
  - `reviewLead`
  - `approveLead`
  - `disqualifyLead`
  - `qualifyLead`
  - `sendLeadToHubSpotQueue`
  - `approveReplyDraft`
  - `rejectReplyDraft`
  - `editReplyDraft`
  - `assignAutomationTask`
  - `completeAutomationTask`
  - `failAutomationTask`
  - `createFollowUpFromLead`
  - `completeFollowUp`
- Added Chinese mock action buttons to Lead Review, AI Draft Review, Automation Tasks, Follow-up Tasks, and HubSpot Sync Queue.
- Added mock UI action handling in `src/main.ts` with active-page re-rendering after mutations.
- Added tests:
  - `src/tests/workflowMutations.test.ts`
  - `src/tests/stateTransitions.test.ts`
  - `src/tests/activityTimeline.test.ts`
- Updated safety tests to explicitly require sensitive terms to be approval-covered by messages or monitor rules.
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 5 Safety

- Mock mutation methods do not send email, call HubSpot, execute OpenClaw, or call social platforms.
- High-risk AI draft approval remains blocked by policy and stays `pending_review`.
- Pending-review drafts cannot transition to `sent`.
- HubSpot sync can move through `queued`, `ready`, and `mock_blocked`, but not real synced success.
- Mock blocked HubSpot sync writes a blocked reason and activity timeline entry.

### Phase 4 Service Layer Decoupling + Safety Tests

- Updated `leadService`, `taskRouterService`, `emailIntelligenceService`, and `hubSpotSyncService` to depend on the repository interface instead of importing `mockData` directly.
- Kept `mockAutomationHubRepository` as the default read-only data source for current mock operation.
- Added blocked mock result typing in `src/adapters/types.ts`.
- Updated mock adapters so unsafe operations return blocked mock results instead of executing or throwing:
  - `mockEmailAdapter.sendEmail()`
  - `mockHubSpotAdapter.writeRecord()`
  - `mockOpenClawAdapter.executeExternalCommand()`
  - `mockOpenClawAdapter.directHubSpotUpdate()`
- Added Vitest and test scripts:
  - `npm run test`
  - `npm run test:run`
- Added tests:
  - `src/tests/safety.test.ts`
  - `src/tests/mockAdapters.test.ts`
  - `src/tests/serviceDecoupling.test.ts`
- Added shared sensitive risk term utility in `src/utils/sensitiveRiskTerms.ts`.
- Verified `npm run typecheck`, `npm run test:run`, and `npm run build` pass.

### Phase 4 Safety

- Confirmed all AI reply drafts remain `pending_review`.
- Confirmed high-risk email records require human approval.
- Confirmed pricing, discount, inventory, payment, refund, replacement, complaint, and legal-risk terms are approval-gated.
- Confirmed mock adapters block email sending, HubSpot writes, OpenClaw external execution, and OpenClaw direct HubSpot updates.
- Confirmed services do not directly import `mockData`.

### Phase 3 Frontend Modularization + Mock Repository Layer

- Split `src/main.ts` page rendering into dedicated page modules under `src/pages`.
- Added shared UI helpers:
  - `src/components/layout.ts`
  - `src/components/cards.ts`
  - `src/components/tables.ts`
  - `src/components/statusBadge.ts`
  - `src/components/sectionHeader.ts`
  - `src/components/emptyState.ts`
  - `src/components/riskBadge.ts`
  - `src/components/actionButtons.ts`
- Added mock repository and store boundaries:
  - `src/repositories/types.ts`
  - `src/repositories/mockAutomationHubRepository.ts`
  - `src/store/automationHubStore.ts`
- Added future adapter interfaces in `src/adapters/types.ts`.
- Updated mock email, OpenClaw, and HubSpot adapters to implement the new adapter contracts.
- Reduced `src/main.ts` from 549 lines to 73 lines; it now handles navigation, page selection, and initialization only.
- Preserved the Chinese UI and mock-only behavior.
- Verified `npm run typecheck` and `npm run build` pass.

### Phase 3 Safety

- No real Gmail, Outlook, IMAP, HubSpot, OpenClaw, or social platform integrations were added.
- No automatic email sending was added.
- Mock adapter methods that would send email, write HubSpot, or let OpenClaw bypass Automation Hub still throw by design.
- AI drafts remain `pending_review`; high-risk content remains `human_approval_required=true`.

### Phase 2 Engineering Foundation

- Upgraded the static skeleton to a Vite + TypeScript frontend project.
- Added `package.json`, `tsconfig.json`, and Vite build scripts.
- Converted the schema concepts into TypeScript domain models in `src/types/domain.ts`.
- Moved mock application data into `src/data/mockData.ts`.
- Added mock adapters:
  - `src/adapters/mockEmailAdapter.ts`
  - `src/adapters/mockOpenClawAdapter.ts`
  - `src/adapters/mockHubSpotAdapter.ts`
- Added service boundaries:
  - `src/services/leadService.ts`
  - `src/services/taskRouterService.ts`
  - `src/services/emailIntelligenceService.ts`
  - `src/services/hubSpotSyncService.ts`
- Added starter folders for `components`, `pages`, and `utils`.
- Converted the visible UI navigation, page titles, table headers, safety banner, and major labels to Chinese.
- Preserved all existing mock scenarios for manual, Gmail, WhatsApp, OpenClaw nova, OpenClaw nina, pending HubSpot sync, AI draft review, and high-risk email approval.
- Verified `npm run typecheck` and `npm run build` pass.

### Phase 2 Safety

- Email sending remains blocked. `mockEmailAdapter.mockSendEmail()` throws by design.
- HubSpot writes remain blocked. `mockHubSpotAdapter.mockWriteHubSpotRecord()` throws by design.
- OpenClaw direct HubSpot writes remain blocked. `mockOpenClawAdapter.mockDirectHubSpotUpdateFromOpenClaw()` throws by design.
- AI reply drafts remain `pending_review`.
- Sensitive pricing, discount, inventory, payment, refund, replacement, complaint, and legal-risk signals remain approval-gated.

### Added

- Added Phase 1 Foundation Skeleton static UI.
- Added core schema document covering `business_units`, `clients`, `leads`, `customers`, `lead_inbox`, `mail_accounts`, `automation_agents`, `automation_tasks`, `email_messages`, `email_monitor_rules`, `ai_analysis_results`, `ai_reply_drafts`, `follow_up_tasks`, `order_signals`, `hubspot_sync_logs`, and `activity_timeline`.
- Added mock data for a manual lead, Gmail lead, WhatsApp lead, OpenClaw nova lead, OpenClaw nina task, pending HubSpot sync, AI reply draft, and high-risk email requiring human approval.
- Added static UI modules for Dashboard, Lead Inbox, Lead Review, Mail Accounts, Automation Agents, Automation Tasks, Matched Emails, AI Draft Review, Follow-up Tasks, HubSpot Sync Queue, Activity Timeline, and Settings / Rules.
- Added mock flow visualization: Raw Lead -> Duplicate Check -> AI Analysis -> Lead Review -> Qualified Lead -> HubSpot Sync Queue -> Follow-up Task.

### Safety

- Confirmed all AI reply drafts use `pending_review`.
- Confirmed the high-risk mock email sets `human_approval_required=true`.
- Confirmed HubSpot sync is queue-only mock data with no real API writes.
- Confirmed OpenClaw agents write only to Automation Hub mock records and cannot directly update HubSpot.
- Confirmed no automatic email sending exists in the skeleton.

### Added

- Created Automation Hub documentation set.
- Defined product positioning as a multi-source automation center instead of a single CRM email module.
- Documented multi-source lead intake across manual entry, OpenClaw, Gmail, Outlook, customer mailboxes, WhatsApp, Instagram, Facebook, Reddit, website forms, CSV or Excel imports, and HubSpot sync.
- Documented multi-mailbox strategy.
- Documented multiple OpenClaw agent support.
- Defined Agent Router / Task Dispatcher responsibilities.
- Defined Lead Inbox and HubSpot Sync Queue concepts.
- Defined data ownership boundaries between Automation Hub, HubSpot, OpenClaw agents, and source systems.
- Added mandatory human approval rules.
- Added safety rule that email must not be sent automatically before Phase 1 completion.
- Added mandatory human confirmation for prices, discounts, inventory, payment, compensation, complaints, legal risk, contractual commitments, and customer disputes.
- Added roadmap through documentation phase, Phase 0, Phase 1, Phase 2, and Phase 3.

### Updated

- Added explicit multi-source intake metadata requirements: `source_type`, `source_platform`, `source_account_id`, `created_by_type`, `created_by_id`, `import_batch_id`, `confidence_score`, and `duplicate_check_status`.
- Added documented table/module specs for `mail_accounts`, `automation_agents`, `automation_tasks`, `business_units`, and `clients`.
- Added business context requirements for internal Cyberskin B2B, agency clients, and future service clients.
- Added explicit rule that HubSpot is not the only customer source, mailbox assumptions must be multi-account, and OpenClaw assumptions must be multi-agent.
- Added explicit restriction that OpenClaw agents must not update HubSpot outside Automation Hub sync rules.
- Expanded safety rules to include refunds and replacements.
- Updated safety documentation to require OpenClaw HubSpot writes to go through Automation Hub sync rules and the HubSpot Sync Queue.
