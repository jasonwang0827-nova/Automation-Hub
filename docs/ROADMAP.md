# Roadmap

## MVP Trial Status

Status: MVP Trial Started after Phase 29.

Phase 0-29 are complete as a mock / read-only / dry-run / manual-handoff MVP.

Trial documentation:
- `docs/MVP_TRIAL_GUIDE.md`
- `docs/MVP_SAFETY_CHECKLIST.md`
- `docs/GMAIL_READONLY_REAL_TEST.md`
- `docs/SYSTEM_FUNCTION_MANUAL.md`
- `docs/OPENCLAW_EXECUTION_SOP.md`

Current MVP boundaries:
- No real email sending.
- No Gmail Send API.
- No Outlook Send API.
- No HubSpot API or token.
- No real OpenClaw execution.
- No real database persistence.
- High-risk approval remains mandatory.
- Activity Timeline remains the audit trail.

Gmail read-only real test:
- OAuth uses `https://www.googleapis.com/auth/gmail.readonly` only.
- Credentials and token stay under `secrets/`.
- Fetch script reads the latest 10 Gmail messages and writes them into the existing Matched Emails data path.
- No send, modify, delete, mark read/unread, auto-reply, HubSpot write, or OpenClaw customer contact is allowed.

## Documentation Phase

Status: current.

Goals:
- Define Automation Hub as a multi-source automation center.
- Document source intake, data ownership, agent routing, email intelligence, HubSpot sync, OpenClaw integration, and safety rules.
- Document `mail_accounts`, `automation_agents`, `automation_tasks`, `business_units`, and `clients`.
- Avoid full feature implementation.

## Phase 0: Foundations

Status: complete as a mock-only skeleton.

Goals:
- Create project structure.
- Define domain models for intake records, source accounts, leads, approvals, agents, tasks, and sync queue items.
- Define `mail_accounts` for Gmail, Outlook, IMAP, and client inboxes.
- Define `automation_agents` for `nova`, `nina`, `email-agent`, `social-agent`, `hubspot-agent`, and future agents.
- Define `automation_tasks` for dispatched work and agent results.
- Define `business_units` and `clients` for internal Cyberskin B2B, agency clients, and future service clients.
- Add read-only mock flows for Lead Inbox and routing review.
- Add configuration format for multiple mailbox accounts and OpenClaw agents.
- Add audit log model.
- Add static UI modules for Dashboard, Lead Inbox, Lead Review, Mail Accounts, Automation Agents, Automation Tasks, Matched Emails, AI Draft Review, Follow-up Tasks, HubSpot Sync Queue, Activity Timeline, and Settings / Rules.
- Add mock data for manual, Gmail, WhatsApp, OpenClaw nova, OpenClaw nina, pending HubSpot sync, AI draft review, and high-risk email approval scenarios.

Restrictions:
- No automatic email sending.
- No production HubSpot writes.
- No production social sends.
- Sensitive operations require human review.
- HubSpot must not be treated as the only customer source.
- Single-mailbox and single-agent assumptions are not allowed.
- All current integrations are mock-only and do not call Gmail, Outlook, HubSpot, OpenClaw, WhatsApp, or social APIs.

## Phase 1: Controlled Operations

Status: superseded by the Phase 2 Engineering Foundation frontend skeleton.

Goals:
- Implement Lead Inbox workflow.
- Implement multi-account mailbox ingestion in a controlled mode.
- Implement AI analysis and draft generation.
- Implement Agent Router / Task Dispatcher.
- Implement HubSpot Sync Queue with approval.
- Implement OpenClaw agent task handoff.
- Implement human approval screens and logs.

Restrictions:
- Phase 1 completion is required before any policy can consider external auto-send.
- Even after Phase 1, pricing, discounts, inventory, payment, refunds, replacements, compensation, complaints, legal risk, and contractual commitments still require human confirmation.

## Phase 2: Engineering Foundation

Status: complete as a Vite + TypeScript mock-adapter frontend foundation.

Goals completed:
- Upgrade the static skeleton to a Vite + TypeScript project.
- Keep the existing mock UI flows and convert visible UI copy to Chinese.
- Convert schema concepts into TypeScript domain models under `src/types/domain.ts`.
- Move mock data into `src/data/mockData.ts`.
- Add mock adapters for email, OpenClaw, and HubSpot under `src/adapters`.
- Add service-layer boundaries for leads, task routing, email intelligence, and HubSpot sync.
- Keep all external APIs mocked: Gmail, Outlook, IMAP, HubSpot, OpenClaw, WhatsApp, and social platforms.
- Keep all AI reply drafts in `pending_review`.
- Keep high-risk pricing, discount, inventory, payment, refund, replacement, complaint, and legal-risk content approval-gated.
- Keep OpenClaw blocked from direct HubSpot updates.

Validation:
- `npm run typecheck`
- `npm run build`

Restrictions:
- No automatic email sending.
- No real mailbox sync.
- No real HubSpot writes.
- No real OpenClaw execution.
- No production social sends.

## Phase 2 Later: Assisted Automation

Goals:
- Add stronger deduplication.
- Add account-specific routing policies.
- Add agent capability management.
- Add retry handling and failure dashboards.
- Add HubSpot conflict review.
- Add reporting for source quality and conversion.

Restrictions:
- Auto-send remains disabled unless explicitly approved by policy, account, channel, and risk level.

## Phase 3: Frontend Modularization + Mock Repository Layer

Status: complete.

Goals completed:
- Split page rendering out of `src/main.ts` into `src/pages/*`.
- Added shared HTML rendering helpers under `src/components/*`.
- Added `src/repositories/mockAutomationHubRepository.ts` as the mock data access layer.
- Added `src/repositories/types.ts` to define the repository contract.
- Added `src/store/automationHubStore.ts` as the page-facing store.
- Added `src/adapters/types.ts` for future `EmailAdapter`, `OpenClawAdapter`, and `HubSpotAdapter` contracts.
- Updated mock email, OpenClaw, and HubSpot adapters to implement the adapter interfaces.
- Kept the Chinese UI and existing mock content.
- Reduced `src/main.ts` to navigation, page composition, and initialization.

Validation:
- `npm run typecheck`
- `npm run build`

Restrictions:
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real OpenClaw execution.
- No real social platform integration.
- No automatic email sending.
- Safety approval rules remain in force for drafts and high-risk content.

## Phase 4: Service Layer Decoupling + Safety Tests

Status: complete.

Goals completed:
- Updated services to depend on the `AutomationHubRepository` interface instead of importing mock data directly.
- Kept `mockAutomationHubRepository` as the default read-only data source.
- Preserved future replacement path for a real repository without changing service business logic.
- Updated mock adapter interfaces to return blocked mock results for unsafe actions.
- Kept mock email, OpenClaw, and HubSpot adapters explicitly marked as mock.
- Added Vitest test scripts: `npm run test` and `npm run test:run`.
- Added safety tests for draft review state, high-risk email approval, sensitive risk terms, blocked adapter behavior, and service decoupling.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real OpenClaw execution.
- No real WhatsApp or social platform integration.
- No automatic email sending.
- Safety approval rules remain in force for drafts and high-risk content.

## Phase 5: Mock Workflow Mutations + State Transition Tests

Status: complete.

Goals completed:
- Added in-memory mock mutation methods to the repository interface and mock repository.
- Added mock state transitions for lead review, draft review, automation tasks, follow-up tasks, HubSpot sync queue, and activity timeline.
- Added service methods for lead review, draft review, task routing, follow-up creation/completion, and HubSpot sync queue status changes.
- Added Chinese UI mock action buttons for Lead Review, AI Draft Review, Automation Tasks, Follow-up Tasks, and HubSpot Sync Queue.
- Added page-level re-rendering after mock mutations.
- Added workflow, state transition, and activity timeline tests.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- All mutations are in-memory mock mutations only.
- No real database writes.
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real OpenClaw execution.
- No real WhatsApp or social platform integration.
- No automatic email sending.
- HubSpot sync cannot reach real `synced` success in this phase.

## Phase 6: Workflow State Machine + Transition Guard

Status: complete.

Goals completed:
- Added centralized workflow/transition guard modules for lead, draft, automation task, HubSpot sync, and follow-up task state changes.
- Added shared transition result structure with `allowed`, `reason`, `requiresHumanApproval`, `riskLevel`, and `blockedBy`.
- Updated mock repository mutations to call workflow guards before changing state.
- Added blocked transition Activity Timeline entries with action, entity, result, reason, blockedBy, and timestamp.
- Updated Activity Timeline UI to display Chinese blocked reasons.
- Added tests for transition guards and every workflow.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No real database writes.
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real OpenClaw execution.
- No real WhatsApp or social platform integration.
- No automatic email sending.
- HubSpot sync cannot reach real `synced` success in this phase.

## Phase 7: Unified MutationResult + UI Feedback

Status: complete.

Goals completed:
- Added a shared `MutationResult<T>` return contract for mock repository and service mutations.
- Standardized mutation outcomes as `success`, `blocked`, or `failed`.
- Returned `allowed`, `reason`, `blockedBy`, `requiresHumanApproval`, `riskLevel`, `entity`, `timelineItem`, and `errorMessage` directly to callers.
- Updated lead, draft, automation task, follow-up, HubSpot sync, and Activity Timeline mutations to return `MutationResult<T>`.
- Added a mock-boundary `attemptHubSpotRealSync` method that always returns a blocked result in the current phase.
- Updated services to preserve blocked reasons and safety metadata from repository results.
- Added Chinese UI feedback for recent operation result, including success, blocked, failed, and human-approval-required states.
- Preserved Activity Timeline writes for key success and blocked operations.
- Added tests for mutation result shape, service reason passthrough, high-risk draft blocking, HubSpot mock-boundary blocking, and UI feedback rendering.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- All mutations remain in-memory mock mutations only.
- No real database writes.
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real OpenClaw execution.
- No real WhatsApp or social platform integration.
- No automatic email sending.
- HubSpot sync cannot reach real `synced` success in this phase.

## Phase 8: Per-page Mutation Feedback + Repository Contract Design

Status: complete.

Goals completed:
- Moved MutationResult UI feedback from a single global banner into per-page feedback state.
- Added `pageFeedback`, `setPageFeedback`, `getPageFeedback`, and `clearPageFeedback` to the Automation Hub store.
- Added per-page feedback rendering for Lead Inbox, Lead Review, Mail Accounts, Automation Agents, Automation Tasks, AI Draft Review, Follow-up Tasks, and HubSpot Sync Queue.
- Kept Activity Timeline as the audit log while allowing pages to read success, blocked, failed, reason, and high-risk human approval metadata directly.
- Added `src/repositories/contracts.ts` to describe future real repository requirements.
- Added `docs/REPOSITORY_CONTRACTS.md` for repository safety, workflow guard, MutationResult, and Activity Timeline rules.
- Updated adapter interface contracts with structured results, dry-run support, and explicit safety boundaries.
- Added `docs/ADAPTER_CONTRACTS.md` for EmailAdapter, HubSpotAdapter, and OpenClawAdapter rules.
- Added tests for page feedback state, repository contract requirements, and adapter contract requirements.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- All repository mutations remain in-memory mock mutations only.
- No real database writes.
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real OpenClaw execution.
- No real WhatsApp or social platform integration.
- No automatic email sending.
- Contracts were documented and typed, but real repository and real adapters were not implemented.

## Phase 9: Agent Router Mock Execution

Status: complete.

Goals completed:
- Added deterministic mock task routing by `task_type`.
- Added capability, status, business unit, and client-scope checks for agent assignment.
- Added mock task service methods for route, run, and complete.
- Added high-risk task execution blocking with human approval reason.
- Added structured OpenClaw mock execution result support.
- Updated Automation Tasks UI with automatic assignment, mock execution, mock completion, mock failure, `result_json`, and last blocked reason.
- Kept OpenClaw external command execution and direct HubSpot update blocked.
- Added tests for routing, mock execution, high-risk blocking, Activity Timeline writes, and OpenClaw boundary behavior.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- All task routing and execution remains in-memory mock behavior.
- No real database writes.
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real OpenClaw execution.
- No real WhatsApp or social platform integration.
- No automatic email sending.

## Phase 10: Configurable Agent Routing Policy + UI Polish

Status: complete.

Goals completed:
- Added `AgentRoutingPolicy` domain type.
- Added mock `agent_routing_policies` data for task-type routing.
- Replaced hardcoded task-to-agent maps in the task router with active policy lookup.
- Added policy checks for task type, business unit, client, priority, risk limit, and active status.
- Kept `allow_high_risk_auto_execute` false for all current mock policies.
- Added inactive policy coverage for tests.
- Updated Automation Tasks UI to show matched routing policy, risk limit, high-risk auto-execution setting, result JSON, and latest blocked reason.
- Preserved all mock-only boundaries and existing safety rules.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- Routing policies are mock in-memory data only.
- No real database writes.
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real OpenClaw execution.
- No real WhatsApp or social platform integration.
- No automatic email sending.
- Mock adapters remain mock adapters.

## Phase 11: Routing Policy Management UI

Status: complete.

Goals completed:
- Added mock routing policy mutation methods to the repository.
- Added policy management methods to the task router service.
- Upgraded Settings / Rules into a routing policy management surface.
- Added Chinese UI sections for email monitor rules, Agent routing policies, safety rules, and mock / real API boundaries.
- Added buttons for activating policy, deactivating policy, toggling human approval, cycling risk limit, viewing fallback agents, and attempting high-risk auto-execution enablement.
- Preserved direct per-page MutationResult feedback for blocked and successful policy actions.
- Kept high-risk auto-execution blocked.
- Added tests for policy management mutations and Settings / Rules rendering.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- All policy mutations remain in-memory mock mutations only.
- No real database writes.
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real OpenClaw execution.
- No real WhatsApp or social platform integration.
- No automatic email sending.
- Mock adapters remain mock adapters.

## Phase 12: Activity Timeline Audit View

Status: complete.

Goals completed:
- Expanded `ActivityTimelineItem` with audit metadata fields.
- Added repository timeline query and summary methods.
- Added store-level timeline filter state.
- Upgraded Activity Timeline into a Chinese audit view with summary cards, filter controls, and a detailed table.
- Added filters for entity type, result, blockedBy, risk level, human approval, actor type, agent, policy, task, lead, customer, date range, and search.
- Added summary metrics for total, success, blocked, failed, high-risk, human approval, entity type, blockedBy, and actor type.
- Preserved compatibility with existing mock timeline records.
- Added tests for timeline filters, summary statistics, and audit page rendering.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- Timeline is mock in-memory audit data only.
- No real database writes.
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real OpenClaw execution.
- No real WhatsApp or social platform integration.
- No automatic email sending.
- Mock adapters remain mock adapters.

## Phase 13: Repository Capability Split

Status: complete.

Goals completed:
- Split the repository contract into capability interfaces:
  - `AutomationHubReadRepository`
  - `AutomationHubMutationRepository`
  - `AutomationHubAuditRepository`
  - `AutomationHubQueryRepository`
  - `AutomationHubIntegrationRepository`
- Kept `AutomationHubRepository` as a composed type for existing services, store, and mock repository compatibility.
- Added read aliases for Lead Inbox, AI analysis results, and order signals.
- Added mock query capabilities for qualified leads, pending review drafts, blocked tasks, high-risk items, pending HubSpot sync items, and open follow-up tasks.
- Added mock integration boundary reporting for Gmail, Outlook, IMAP, HubSpot, OpenClaw, social platforms, and database status.
- Kept all mutations returning `MutationResult<T>` and passing through workflow guards.
- Updated repository contracts documentation with capability responsibilities.
- Added tests for capability composition, query capabilities, integration boundary reporting, workflow guard preservation, and blocked timeline writes.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- All repository behavior remains mock and in-memory.
- No real database writes.
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real OpenClaw execution.
- No real WhatsApp or social platform integration.
- No automatic email sending.
- Mock adapters remain mock adapters.

## Phase 14: Repository / Adapter Factory + Environment Mode

Status: complete.

Goals completed:
- Added `EnvironmentMode` with supported values:
  - `mock`
  - `dry_run`
  - `real_disabled`
- Kept `mock` as the default mode and intentionally avoided a real execution mode.
- Added feature flags with all real integration flags disabled by default.
- Added repository factory wiring through `createAutomationHubRepository(mode)`.
- Added adapter factory wiring through `createEmailAdapter(mode)`, `createOpenClawAdapter(mode)`, and `createHubSpotAdapter(mode)`.
- Kept dry-run as a mock-backed placeholder.
- Kept real-disabled mode blocked and reporting disabled integration boundaries.
- Updated the Automation Hub store to use the repository and adapter factories.
- Upgraded Settings / Rules to show environment mode, feature flags, adapter modes, integration health, and mock boundary status in Chinese UI.
- Added tests for environment mode, feature flags, repository factory, adapter factory, and integration boundary UI.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No real database repository was added.
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real OpenClaw execution.
- No real WhatsApp or social platform integration.
- No automatic email sending.
- Real-disabled mode does not execute real external operations.
- Mock and dry-run adapters remain blocked for unsafe external writes.

## Phase 15: System Health + Environment Audit View

Status: complete.

Goals completed:
- Added System Health domain types for feature flags, repository mode, adapter modes, mock boundary status, and aggregate health state.
- Added `systemHealthService` with:
  - `getSystemHealthStatus()`
  - `getDisabledRealOperations()`
  - `getEnabledMockBoundaries()`
  - `auditSystemHealth()`
- Added a Chinese System Health page that displays:
  - Environment mode
  - Repository mode
  - Adapter factory status
  - Feature flags
  - Integration health
  - Mock boundary status
  - Disabled real operations
- Added a System Health navigation item.
- Added System Health per-page feedback.
- Added Activity Timeline audit writes for `system_health_audit`.
- Added high-risk blocked audit behavior for future dangerous feature flag configurations.
- Updated Settings / Rules to point environment status review to the System Health page.
- Added tests for service behavior, page rendering, Activity Timeline audit writes, and dangerous configuration blocking.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No real execution mode was added.
- No real database repository was added.
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real OpenClaw execution.
- No real WhatsApp or social platform integration.
- No automatic email sending.
- System Health reads and audits mock / disabled / dry-run state only.

## Phase 16: OpenClaw Task JSON Contract + Dashboard Health Summary

Status: complete.

Goals completed:
- Added OpenClaw contract types:
  - `OpenClawTaskPayload`
  - `OpenClawTaskContext`
  - `OpenClawTaskSafety`
  - `OpenClawTaskTarget`
  - `OpenClawTaskInstruction`
  - `OpenClawTaskResult`
  - `OpenClawTaskError`
  - `OpenClawBlockedResult`
  - `OpenClawAgentCapability`
- Added `openClawContractService` for building and validating payloads and results.
- Updated `mockOpenClawAdapter` to accept `OpenClawTaskPayload` and return `OpenClawTaskResult`.
- Added dry-run and blocked result support for the OpenClaw contract.
- Updated task router mock completion to store `OpenClawTaskResult` in `automation_tasks.result_json`.
- Added Activity Timeline metadata for task completion contract results.
- Added Dashboard System Health summary with environment mode, safety status, disabled real operations, and latest system health audit result.
- Added tests for contracts, contract service, mock adapter contract behavior, task result persistence, and Dashboard health summary.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No real OpenClaw command execution was added.
- No real database repository was added.
- No real Gmail, Outlook, or IMAP integration.
- No real HubSpot integration.
- No real WhatsApp or social platform integration.
- No automatic email sending.
- OpenClaw direct HubSpot updates and external commands remain blocked.

## Phase 17: OpenClaw Task Payload / Result Preview UI

Status: complete.

Goals completed:
- Added an OpenClaw Task Preview page in the Chinese UI.
- Added a reusable JSON viewer for payload, dry-run result, and validation output.
- Added store/service methods for:
  - `getOpenClawTaskPreview(taskId)`
  - `getOpenClawDryRunPreview(taskId)`
  - `validateTaskPayloadPreview(taskId)`
  - `auditOpenClawTaskPreview(taskId)`
- Preview payloads are generated from the existing OpenClaw Task JSON contract.
- Dry-run results use the existing OpenClaw Result JSON contract.
- Preview generation writes Activity Timeline audit entries.
- Added tests for the preview page, preview service, and JSON viewer.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No real OpenClaw command execution was added.
- No real Gmail, Outlook, IMAP, HubSpot, WhatsApp, social platform, or database integration was added.
- No automatic email sending was added.
- Direct HubSpot update and external command execution remain blocked.
- Preview and dry-run output remain mock-only.

## Phase 18: OpenClaw Preview Interaction + Dry-run Adapter Foundation

Status: complete.

Goals completed:
- Added selected OpenClaw preview task state to the Automation Hub store.
- OpenClaw Preview now lets operators select different automation tasks.
- Payload JSON, validation result, Dry-run Result JSON, and Safety Summary update from the selected task.
- Added dry-run foundation methods to the OpenClaw adapter contract:
  - `executeTaskDryRun(payload)`
  - `validateDryRunCapability()`
  - `getOpenClawAdapterMode()`
  - `getDryRunBoundaryStatus()`
- Mock OpenClaw adapter returns `status: dry_run` for dry-run execution.
- Dry-run boundary status reports real execution, email send, and HubSpot write disabled.
- Preview generation writes `openclaw_task_preview` Activity Timeline entries.
- Dry-run result generation writes `openclaw_dry_run_preview` Activity Timeline entries.
- Added tests for preview selection, dry-run foundation, and Activity Timeline audit writes.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No real OpenClaw command execution was added.
- No real email, HubSpot, social, or database operation was added.
- No automatic email sending was added.
- Direct HubSpot update and external command execution remain blocked.

## Phase 19: OpenClaw CLI Dry-run Adapter

Status: complete.

Goals completed:
- Added `openClawCliDryRunAdapter`.
- Added local `scripts/openclaw-dry-run-wrapper.ts`.
- Added CLI dry-run file path generation under `.openclaw-dry-run`.
- Added payload file write support.
- Added safe wrapper execution support that returns `OpenClawTaskResult`.
- Added safety flags to `OpenClawTaskSafety`.
- Added `enableOpenClawCliDryRun = true` while keeping real OpenClaw execution disabled.
- Updated adapter factory so:
  - `mock` returns the mock OpenClaw adapter.
  - `dry_run` returns the CLI dry-run adapter.
  - `real_disabled` remains blocked/mock.
- Updated OpenClaw Preview with CLI dry-run buttons and file/result display.
- Added Activity Timeline events for CLI payload write, start, completed, blocked, and failed.
- Added tests for adapter file writes, wrapper reads, unsafe payload blocking, factory mode, default environment mode, and UI rendering.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- The wrapper does not call the real `openclaw` command.
- No real shell execution is added.
- No real email, HubSpot, WhatsApp, social, or database operation is added.
- No real mode is added.
- Real OpenClaw execution feature flag remains disabled.

## Phase 20: CLI Dry-run Observability + System Health Integration

Status: complete.

Goals completed:
- Added CLI dry-run status types.
- Added adapter status methods for latest CLI dry-run state, file paths, and safety check.
- Added CLI dry-run status to System Health status.
- Added an OpenClaw CLI Dry-run section to System Health.
- Added CLI dry-run summary to Dashboard.
- Added Activity Timeline action filtering for CLI dry-run events.
- Added quick filters for OpenClaw dry-run, dry-run blocked, dry-run failed, and dry-run success.
- Added dry-run metadata display in Timeline rows.
- Added tests for status, System Health, Timeline filters, and Dashboard summary.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No real OpenClaw command execution was added.
- No real email, HubSpot, WhatsApp, social, or database operation was added.
- No real mode was added.
- `enableRealOpenClawExecution` remains disabled.

## Phase 21: CLI Dry-run Artifact Registry

Status: complete.

Goals completed:
- Added OpenClaw dry-run artifact types.
- Added `openClawArtifactRegistryService`.
- Registered artifacts after CLI dry-run payload writes and wrapper runs.
- Added recent artifact reads, task lookup, registry summary, and safe cleanup.
- Enforced cleanup scope to `.openclaw-dry-run` and `.input.json` / `.result.json`.
- Added Activity Timeline entries for artifact registration and cleanup.
- Added System Health artifact summary.
- Added OpenClaw Preview recent dry-run files section and safe cleanup action.
- Added tests for registry, cleanup, safety blocking, System Health summary, and Preview rendering.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No real OpenClaw command execution was added.
- No real email, HubSpot, WhatsApp, social, or database operation was added.
- No real mode was added.
- `enableRealOpenClawExecution` remains disabled.

## Phase 22: OpenClaw CLI Capability Detection

Status: complete.

Goals completed:
- Added OpenClaw CLI capability detection types.
- Added `openClawCapabilityService`.
- Added safe command detection for command existence and version output only.
- Added workspace detection for Automation Hub, Nova, and Nina paths.
- Added agent workspace detection for `nova` and `nina`.
- Added command safety helpers that block run, task, login, send, HubSpot, social, and agent execution command forms.
- Added store methods for capability status, audit execution, and latest audit summary.
- Added System Health section for OpenClaw CLI capability detection.
- Added Dashboard summary for OpenClaw CLI, Nova workspace, Nina workspace, and latest detection time.
- Added Activity Timeline entries for capability and workspace detection.
- Added tests for detection behavior, safety command filtering, System Health rendering, and Dashboard summary.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No real OpenClaw task execution was added.
- No real OpenClaw agent execution was added.
- No real email, HubSpot, WhatsApp, social, or database operation was added.
- No real mode was added.
- `enableRealOpenClawExecution` remains disabled.

## Phase 23: OpenClaw Environment Profile + Detection Persistence

Status: complete.

Goals completed:
- Added OpenClaw environment profile types.
- Added detection and dry-run audit record types.
- Added mock profiles:
  - `Nova Local`
  - `Nina Local`
  - `Automation Hub Local`
- Added repository reads for profiles and audit records.
- Added repository mock mutations for profile status, detection audit records, and dry-run audit records.
- Added profile detection methods to `openClawCapabilityService`.
- Associated OpenClaw dry-run artifacts with optional `profile_id`.
- Added profile metadata to OpenClaw payload previews.
- Added System Health OpenClaw environment profile section.
- Added OpenClaw Preview profile selection.
- Added Dashboard profile summary.
- Added Activity Timeline actions for profile detection, profile status updates, and profile dry-run audit records.
- Added tests for profiles, detection audit, dry-run audit, System Health rendering, and Dashboard summary.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No real OpenClaw task execution was added.
- No real OpenClaw agent execution was added.
- No real email, HubSpot, WhatsApp, social, or database operation was added.
- No real mode was added.
- `enableRealOpenClawExecution` remains disabled.

## Phase 24: OpenClaw Controlled Dry-run Execution

Status: complete.

Goals completed:
- Added `openClawControlledDryRunService`.
- Added controlled dry-run preflight, payload write, wrapper execution, result persistence, and summary methods.
- Blocked missing profiles, inactive profiles, dangerous profile real execution, unsafe safety flags, high-risk tasks, and human-approval-required tasks.
- Kept all controlled execution inside dry-run wrapper boundaries.
- Saved successful `OpenClawTaskResult` into `automation_tasks.result_json`.
- Registered dry-run artifacts with `profile_id` and `task_id`.
- Recorded profile dry-run audit records.
- Added controlled dry-run actions to OpenClaw Preview and Automation Tasks.
- Added controlled dry-run summaries to System Health and Dashboard.
- Added Activity Timeline actions for preflight, blocked, started, completed, failed, and persisted result states.
- Added tests for preflight, safety blocking, success persistence, artifact integration, failure handling, and UI rendering.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No real OpenClaw task execution was added.
- No real OpenClaw agent execution was added.
- No real email, HubSpot, WhatsApp, social, or database operation was added.
- No real mode was added.
- `enableRealOpenClawExecution` remains disabled.

## Phase 25: Multi Mailbox + Gmail/Outlook Read-only Foundation

Status: complete as mock/read-only foundation.

Goals completed:
- Added `MailAccountProfile`, `MailFetchLog`, `MailMessageFetchResult`, and `MailDedupeResult` domain models.
- Added mock read-only mailbox profiles for:
  - `Cyberskin Sales Gmail`
  - `Client Demo Outlook`
  - `Mock Support Inbox`
- Added read-only email adapter contract methods:
  - `validateReadOnlyCapability(accountId)`
  - `fetchMessagesReadOnly(accountId, options)`
  - `getLastFetchStatus(accountId)`
  - `attemptSendEmailBlocked(payload)`
- Updated the mock email adapter to return mock inbound messages only.
- Added repository support for mailbox profiles, fetch logs, read-only saved messages, dedupe, and account-scoped email queries.
- Added `mailReadOnlyService` with preflight, fetch, dedupe, save, summary, and blocked-send methods.
- Added Mail Accounts UI actions for validating read-only capability, fetching messages, viewing fetch logs, and testing blocked send.
- Updated Matched Emails, System Health, and Dashboard with read-only mailbox status and fetch summaries.
- Added Activity Timeline actions for read-only preflight, fetch, dedupe, save, failure, and blocked send.
- Added tests for profiles, adapter behavior, service preflight/fetch, dedupe, UI rendering, and blocked send.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No real Gmail, Outlook, or IMAP API connection was added.
- No email send or auto-reply path was added.
- No HubSpot write path was added.
- No OpenClaw customer reply path was added.
- No real database persistence was added.
- `enableRealEmailSend` remains disabled.

## Phase 26: Email Intake to Lead Inbox Mapping

Status: complete as mock-only mapping foundation.

Goals completed:
- Added Email Intake domain types:
  - `EmailIntakeRule`
  - `EmailIntakeMatchResult`
  - `EmailToLeadMappingResult`
  - `CustomerCandidate`
  - `EmailIntakeProcessingLog`
- Added mock Email Intake rules for wholesale/quote, PO/reorder, complaint/wrong/missing item, shipment/tracking, and sample/product-test emails.
- Added repository/store support for intake rules, customer candidates, processing logs, email-to-lead mapping, Lead Inbox item creation, and `email_analysis` task creation.
- Expanded `emailIntelligenceService` with rule matching, risk detection, customer candidate extraction, Lead Inbox mapping, and read-only fetched email processing.
- Added Matched Emails UI actions:
  - Process to Lead Inbox.
  - Batch process current account email.
  - View matching rules.
  - View customer candidate.
- Updated Lead Inbox, Lead Review, Automation Tasks, and Dashboard to show email intake metadata and pending `email_analysis` task summaries.
- Added Activity Timeline actions for rule match, no-rule match, mapping start/completion/blocking, customer candidate creation, Lead Inbox creation, task creation, and high-risk email flagging.
- Added tests for rules, mapping, candidates, task creation, safety, and UI.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No email sending or auto-reply was added.
- No HubSpot write was added.
- No real database persistence was added.
- No real Gmail, Outlook, IMAP, WhatsApp, social, or OpenClaw execution was added.
- High-risk email remains human-approval-gated.

## Phase 27: Email Analysis Routing + Draft Generation

Status: complete as mock/controlled-dry-run foundation.

Goals completed:
- Added Email Analysis domain types:
  - `EmailAnalysisResult`
  - `EmailAnalysisSummary`
  - `EmailAnalysisSuggestedAction`
  - `EmailReplyDraftSource`
  - `EmailFollowUpRecommendation`
- Added repository/store support for pending email analysis tasks, routing to `nova`, mock controlled dry-run, analysis result creation, reply draft creation, and follow-up creation.
- Expanded `emailIntelligenceService` with:
  - `getPendingEmailAnalysisTasks()`
  - `routePendingEmailAnalysisTask(taskId)`
  - `analyzeEmailTaskWithControlledDryRun(taskId, profileId)`
  - `generateEmailAnalysisResult(taskId, openClawResult)`
  - `generateReplyDraftFromAnalysis(analysisId)`
  - `generateFollowUpFromAnalysis(analysisId)`
  - `processEmailAnalysisTaskEndToEnd(taskId, profileId)`
- Updated Automation Tasks UI with email analysis actions for nova routing, dry-run, analysis result, draft, and follow-up generation.
- Updated Matched Emails, Lead Inbox, AI Draft Review, Follow-up Tasks, and Dashboard with email analysis status and generated artifact summaries.
- Added Activity Timeline actions for routing, dry-run start/completion/blocking, result creation, draft creation, follow-up creation, and high-risk review.
- Added tests for routing, dry-run payload/result, analysis result, reply draft, follow-up generation, safety, and UI.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No email sending or auto-reply was added.
- No HubSpot write was added.
- No real OpenClaw execution was added.
- No real database persistence was added.
- Generated drafts remain `pending_review`.
- High-risk email remains human-approval-gated.

## Phase 28: Email Approval Workspace + HubSpot Manual Handoff

Status: complete as mock/manual-review foundation.

Goals completed:
- Added Email Approval Workspace domain types:
  - `EmailApprovalWorkspaceItem`
  - `EmailApprovalStatus`
  - `HubSpotManualHandoffCard`
  - `HubSpotManualHandoffStatus`
  - `ManualHandoffCopyBlock`
- Added repository/store support for:
  - creating approval workspace items from email analysis
  - marking drafts as needs revision
  - approving low-risk drafts for manual send only
  - skipping approval items
  - adding reviewer notes
  - creating HubSpot manual handoff cards
  - marking handoff cards copied, manually entered, or skipped
- Expanded `emailIntelligenceService` with approval workspace and manual handoff methods.
- Added the `邮件审核工作台` page with Source Email, Customer Candidate, Lead Inbox, Email Analysis, Reply Draft, Follow-up Task, and HubSpot Manual Handoff Card in one review surface.
- Updated AI Draft Review with a button to join the approval workspace and show workspace status.
- Updated Dashboard with pending review, needs revision, approved-for-manual-send, pending manual handoff, and manually-entered counts.
- Added Activity Timeline actions for approval and manual handoff operations.
- Added tests for workspace creation, safety, handoff cards, copy blocks, and UI rendering.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No email sending or auto-reply was added.
- No HubSpot API integration was added.
- No HubSpot dry-run sync or controlled write was added.
- No HubSpot token flow was added.
- No real database persistence was added.
- High-risk drafts cannot be directly approved for manual send.
- `approved_for_manual_send` is not a sent email state.

## Phase 29: Manual Email Approval Send / Export

Status: complete as local/manual-send tracking foundation.

Goals completed:
- Added manual email send domain types:
  - `ManualEmailSendStatus`
  - `ManualEmailSendRecord`
  - `EmailDraftCopyBlock`
  - `EmailDraftExportBlock`
- Added repository/store support for:
  - reading manual send records
  - creating manual send records from approved workspace items
  - marking drafts copied/exported
  - marking emails manually sent as local state
  - skipping manual send
  - creating post-send follow-up tasks
  - queue summary counts
- Expanded `emailIntelligenceService` with manual send preparation, copy/export, local manually-sent marking, and post-send follow-up methods.
- Updated Email Approval Workspace with an `人工发送` section.
- Added reviewer queue filters for pending review, needs revision, approved for manual send, high-risk, ready for manual send, manually sent, and skipped.
- Updated Dashboard with manual send queue summaries.
- Added Activity Timeline actions for manual send record creation, copy, export, local sent marking, skipped send, and post-send follow-up.
- Added tests for manual send records, safety blocking, export/copy behavior, follow-up creation, queue filters, and UI.

Validation:
- `npm run typecheck`
- `npm run test:run`
- `npm run build`

Restrictions:
- No Gmail Send API was added.
- No Outlook Send API was added.
- No automatic email sending or auto-reply was added.
- No HubSpot write or token flow was added.
- No real database persistence was added.
- `manually_sent` is a local user-confirmed status only.
- Timeline metadata keeps `real_email_sent=false`.

## Future Backlog

The MVP trial should inform prioritization for:

- Real database persistence.
- Productionized real Gmail read-only integration.
- Optional Gmail Send API after explicit manual approval policy.
- Optional HubSpot API integration.
- Deployment.
- Permissions and user roles.
- Production-grade audit retention.
- Account-level approval policies.

## Phase 30: Selective Automation

Goals:
- Allow tightly scoped automation for low-risk internal tasks.
- Add policy-driven approvals.
- Add advanced sync reconciliation.
- Add expanded social intake.
- Add import mapping templates for CSV and Excel.

Permanent Safety Rules:
- Human confirmation is mandatory for pricing, discounts, inventory, payment, refunds, replacements, compensation, complaints, legal risk, contractual commitments, and customer disputes.
- All external actions remain auditable.
