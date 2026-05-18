# Safety Rules

## Primary Rule

Before Phase 1 completion, Automation Hub must not automatically send emails or external messages.

AI and OpenClaw agents may prepare drafts, summaries, recommendations, and tasks, but external communication requires human approval.

## Mandatory Human Confirmation

Human confirmation is required for all content involving:
- Prices
- Discounts
- Inventory
- Payment
- Compensation
- Complaints
- Refunds or replacements
- Legal risk
- Contractual commitments
- Customer disputes
- Refunds or credits
- Guarantees or warranties

## Approval Scope

Approval must apply before:
- Sending email
- Sending social messages
- Writing sensitive notes to HubSpot
- Creating or updating deal value
- Confirming payment status
- Confirming inventory status
- Offering refunds or replacements
- Offering compensation
- Resolving complaints
- Making legal or contractual statements

## AI Output Rules

AI output must be treated as advisory unless a later approved policy explicitly allows automation.

AI should provide:
- Confidence
- Reasoning summary
- Risk flags
- Source references when available
- Recommended human action when needed

## Agent Safety

OpenClaw agents must:
- Respect account-level permissions.
- Avoid external sends unless approved.
- Return sensitive tasks to human review.
- Log actions and outputs.
- Preserve evidence links or source references.
- Avoid direct HubSpot updates unless routed through Automation Hub sync rules and the HubSpot Sync Queue.

## Deduplication Safety

Low-confidence duplicate merges require human review.

No automation should merge identities when source evidence is ambiguous or conflicting.

## CRM Safety

HubSpot writes must be queued, logged, and approval-gated for sensitive operations.

Automation Hub must not silently overwrite sensitive HubSpot fields.

## Transition Guard Safety

Workflow state changes must pass through centralized transition guards before repository mutations change state.

Blocked transitions must:
- Preserve the current state.
- Write an Activity Timeline entry.
- Include action, entity type, entity ID, result `blocked`, reason, blockedBy, and timestamp.
- Surface a human-readable blocked reason in the UI.

Current mock-phase restrictions:
- Drafts cannot transition to `sent` or `real_sent`.
- High-risk drafts cannot be approved automatically.
- HubSpot sync cannot transition to real `synced`; it may only move through `queued`, `ready`, and `mock_blocked`.
- Completed follow-up tasks cannot be reopened or rescheduled.
- Disqualified leads cannot become qualified or customers without a future explicit policy.

## Mutation Result Safety

Repository and service mutations must return a unified `MutationResult<T>` so UI code can show the operation result directly without inferring safety state from logs.

Required mutation result behavior:
- Successful operations return `status: "success"` and `allowed: true`.
- Guard-blocked operations return `status: "blocked"` and `allowed: false`.
- Runtime errors return `status: "failed"` and `allowed: false`.
- Blocked operations must include a human-readable `reason`.
- High-risk blocked operations must include `requiresHumanApproval: true`.
- Blocked and key successful operations should include the related `timelineItem`.
- Services must not swallow or overwrite guard reasons, `blockedBy`, risk level, or human approval metadata.

UI feedback must display:
- Success: operation completed.
- Blocked: operation blocked plus the blocked reason.
- Failed: operation failed plus the error message.
- High-risk blocked: a visible human approval warning.

Current mock-boundary rule:
- A real HubSpot sync attempt must return a blocked `MutationResult` with `blockedBy: "mock_boundary"` until a real adapter and approval policy exist.

## Per-Page Feedback Safety

Each operational page should display its own latest `MutationResult` feedback instead of relying on a single global banner or Activity Timeline lookup.

Per-page feedback must:
- Preserve the exact `status`, `reason`, `blockedBy`, `requiresHumanApproval`, and `riskLevel` returned by the repository or service.
- Display blocked reasons directly on the page where the action occurred.
- Display high-risk human approval warnings directly on the page where the action occurred.
- Remain non-persistent in the current mock phase.
- Not replace Activity Timeline audit records.

## Repository and Adapter Contract Safety

Future real repositories and adapters must follow the contract documents:
- `docs/REPOSITORY_CONTRACTS.md`
- `docs/ADAPTER_CONTRACTS.md`

Real repositories must not bypass workflow guards, safety rules, or Activity Timeline logging.

Real adapters must not:
- Send email directly from repository or UI code.
- Let OpenClaw directly update HubSpot.
- Write HubSpot outside the HubSpot Sync Queue and HubSpot Sync Service boundary.
- Return unstructured boolean-only results for external operations.

## Environment Mode and Feature Flag Safety

Current supported environment modes:
- `mock`
- `dry_run`
- `real_disabled`

There is intentionally no real execution mode in the current phase.

All real integration feature flags default to disabled:
- Real email read
- Real email send
- Real HubSpot sync
- Real OpenClaw execution
- Real social intake
- Database persistence

The repository factory and adapter factory may return mock or dry-run placeholders only. `real_disabled` must report disabled status and must not execute real external operations.

Future real adapters must use dry-run mode before any real external write path is considered.

## System Health Audit Safety

System Health must report environment and integration state without triggering external operations.

The System Health audit must verify:
- Real operations are disabled.
- Database persistence is disabled.
- Real email sending is disabled.
- Real HubSpot sync is disabled.
- Real OpenClaw execution is disabled.

`auditSystemHealth()` must write an Activity Timeline entry with `entity_type: system` and `action: system_health_audit`.

If any real integration feature flag is enabled, the audit must return a blocked result with:
- `blockedBy: safety`
- `riskLevel: high`
- `requiresHumanApproval: true`

In the current phase the expected audit result is success because all real operations remain disabled.

## Agent Router Mock Execution Safety

Mock Agent Router execution must remain inside Automation Hub.

Routing decisions must use active mock routing policies rather than hardcoded task maps. A policy must match task type, business unit, client scope, priority, and risk level before assignment.

Allowed mock flow:
- `pending -> assigned -> running -> completed`
- `pending / assigned / running -> failed`

Blocked conditions:
- Missing mapped agent.
- Missing active routing policy.
- Inactive mapped agent.
- Agent capability mismatch.
- Business unit mismatch.
- Client mismatch unless the agent is global with `client_id: null`.
- Task risk exceeds policy risk limit.
- High-risk or human-approval-required task auto-execution.

High-risk or human-approval-required tasks must return:

`高风险任务需要人工审批，不能自动执行`

OpenClaw mock execution must write only to Automation Hub mock task results and Activity Timeline. It must not execute real OpenClaw commands or update HubSpot directly.

All current routing policies must keep `allow_high_risk_auto_execute: false`.

## OpenClaw Contract Safety

Automation Hub must build an `OpenClawTaskPayload` before handing work to an OpenClaw adapter.

The payload safety block must state:
- No real external calls.
- No email sending.
- No direct HubSpot update.
- No external command execution.
- Whether human approval is required.
- Risk level.
- Blocked sensitive terms.

High-risk tasks must set `human_approval_required: true`.

OpenClaw results must use `OpenClawTaskResult` with status:
- `success`
- `dry_run`
- `blocked`
- `failed`

`blocked` results must include `blocked_reason`.

OpenClaw agents must not bypass Automation Hub to update HubSpot. Direct HubSpot update and external command execution remain blocked in the mock adapter.

## OpenClaw Preview and Dry-run Safety

OpenClaw Task Preview is inspection-only.

Selecting a task may generate:
- Payload JSON.
- Payload validation result.
- Dry-run result JSON.
- Safety Summary.

These actions must not:
- Execute real OpenClaw commands.
- Send email.
- Write HubSpot.
- Call social platforms.
- Persist to a real database.

Dry-run adapter foundation methods must preserve the mock boundary:
- `executeTaskDryRun(payload)` returns `status: dry_run`.
- `validateDryRunCapability()` must report real execution disabled.
- `getDryRunBoundaryStatus()` must report external command and direct HubSpot update blocking.

Preview and dry-run actions must write Activity Timeline entries with adapter mode and disabled real-operation metadata.

## OpenClaw CLI Dry-run Safety

The CLI dry-run adapter is a local file and wrapper boundary. It is not real OpenClaw execution.

The default environment mode remains `mock`. The CLI dry-run adapter is available only when an explicit `dry_run` adapter is created.

The wrapper must block any payload unless the safety block states:
- `allow_send_email: false`
- `allow_hubspot_update: false`
- `allow_external_command: false`
- `allow_auto_reply: false`
- `require_human_approval: true`
- `no_real_external_calls: true`
- `no_email_send: true`
- `no_direct_hubspot_update: true`
- `no_external_command: true`

The wrapper must return `status: blocked` when any unsafe flag is present.

The CLI dry-run adapter and wrapper must not:
- Call the real `openclaw` command.
- Execute shell commands.
- Send email.
- Write HubSpot.
- Call WhatsApp or social platforms.
- Persist to a real database.

CLI dry-run audit entries must include file paths, adapter mode, dry-run state, and `real_execution_enabled: false`.

## CLI Dry-run Observability Safety

CLI dry-run observability may display file paths and summary metadata, but it must not read sensitive file contents into the UI.

Allowed observability fields:
- input file path
- output file path
- adapter mode
- dry-run status
- blocked reason
- error message
- safety check result
- last run timestamp

System Health, Dashboard, and Activity Timeline may show CLI dry-run status only as audit metadata.

They must not:
- Execute OpenClaw.
- Send email.
- Write HubSpot.
- Call social platforms.
- Persist to a real database.
- Enable `enableRealOpenClawExecution`.

## CLI Dry-run Artifact Cleanup Safety

OpenClaw dry-run artifact cleanup must be limited to files generated by the CLI dry-run boundary.

Allowed cleanup scope:
- Files under `.openclaw-dry-run`.
- Files ending in `.input.json`.
- Files ending in `.result.json`.

Blocked cleanup scope:
- Any path outside `.openclaw-dry-run`.
- Source files under `src`.
- Documentation files under `docs`.
- Package, lock, config, or build files.
- Any file that is not `.input.json` or `.result.json`.

If any cleanup candidate violates the allowed scope, cleanup must return a blocked `MutationResult` and write an Activity Timeline record with `openclaw_dry_run_artifact_cleanup_blocked`.

Cleanup may remove stale local dry-run files, but it must not read payload contents into the UI and must not trigger any external operation.

## OpenClaw CLI Capability Detection Safety

OpenClaw CLI capability detection is environment inspection only.

Allowed checks:
- Command existence: `which openclaw`
- Version checks: `openclaw --version` and `openclaw version`
- Local path checks for Automation Hub, Nova, and Nina workspaces
- Readability and directory checks for configured agent workspaces

Forbidden commands and behaviors:
- `openclaw run`
- `openclaw task run`
- `openclaw channels login`
- `openclaw agents run`
- Sending email or social messages
- Writing HubSpot
- Logging into external channels
- Running real OpenClaw agents or tasks
- Enabling `enableRealOpenClawExecution`

Detection results must always report:
- `real_execution_enabled=false`
- `safe_detection_only=true`

Capability audits may write Activity Timeline metadata, but they must not trigger external business operations.

## OpenClaw Environment Profile Safety

OpenClaw environment profiles are configuration and audit metadata only.

Every profile must keep:
- `real_execution_enabled=false`
- `safe_detection_only=true`

Allowed profile behavior:
- Store workspace paths for safe detection.
- Store command name metadata.
- Store mock/dry-run adapter mode.
- Record detection audit results.
- Record dry-run audit summaries and artifact paths.
- Update profile status between active, inactive, and unavailable.

Forbidden profile behavior:
- Enabling real OpenClaw execution.
- Running real OpenClaw tasks or agents.
- Sending email or social messages.
- Writing HubSpot.
- Logging into external channels.
- Persisting profile changes to a real database in the current phase.

Dry-run artifacts may reference a profile id, but must still follow artifact cleanup safety rules and may not expose full payload content in UI lists.

## OpenClaw Controlled Dry-run Safety

Controlled dry-run execution is allowed only through the local dry-run wrapper boundary.

Preflight must pass before any payload file is written or wrapper is invoked.

Preflight must block when:
- task is missing
- profile is missing
- profile is inactive or unavailable
- profile dry-run is disabled
- profile real execution is enabled
- `enableRealOpenClawExecution` is enabled
- payload allows email sending
- payload allows HubSpot update
- payload allows external command
- payload allows auto reply
- payload does not require human approval
- task is high-risk
- task requires human approval

Blocked preflight must:
- return a blocked `MutationResult`
- keep task state unchanged
- write Activity Timeline
- not write payload files
- not run the wrapper

Successful controlled dry-run may write local dry-run JSON files, run the safe wrapper, save `OpenClawTaskResult` to `automation_tasks.result_json`, register an artifact, and record profile dry-run audit metadata.

Controlled dry-run must never:
- execute `openclaw run`
- execute `openclaw task run`
- execute `openclaw channels login`
- send email
- write HubSpot
- call WhatsApp or social platforms
- persist to a real database
- enable real mode

## Phase 25 Mail Read-only Safety

Mailbox integration remains read-only.

Allowed:
- Validate mailbox read-only capability.
- Fetch mock/read-only inbound messages.
- Deduplicate inbound messages by `message_id` and `thread_id`.
- Save unique inbound messages to `email_messages`.
- Write fetch logs and Activity Timeline records.

Blocked:
- Sending email.
- Replying automatically.
- Creating outbound email during read-only fetch.
- Letting OpenClaw directly reply to customers.
- Using read-only fetch to write HubSpot records.

Preflight must block mailbox fetch when:
- The account is missing.
- The account is inactive or unavailable.
- `read_only_enabled=false`.
- `send_enabled=true`.
- `real_send_enabled=true`.
- `enableRealEmailSend=true`.

All send attempts must return a blocked result and write `mail_send_attempt_blocked`.

High-risk mail content can only create reviewable inbound evidence, draft review tasks, or human follow-up work. It must not be sent or replied to automatically.

## Phase 26 Email Intake Mapping Safety

Email Intake mapping is mock-only and inbound-only.

Allowed:
- Match inbound `email_messages` against mock `EmailIntakeRule` records.
- Create `CustomerCandidate` records.
- Create Lead Inbox items.
- Create pending `email_analysis` automation tasks.
- Write processing logs and Activity Timeline records.

Blocked:
- Sending email.
- Automatic replies.
- Creating approved drafts from email mapping.
- Writing HubSpot.
- Direct customer contact by OpenClaw.
- WhatsApp or social actions.

High-risk email, including complaint, refund, replacement, payment, inventory, discount, wrong item, and missing item cases, must set `human_approval_required=true`.

OpenClaw may only analyze these tasks later through mock or dry-run boundaries. It must not contact customers.

## Phase 27 Email Analysis Safety

Email analysis routing and draft generation remain mock/dry-run only.

Allowed:
- Route pending `email_analysis` tasks to `nova`.
- Run mock/controlled dry-run analysis.
- Create `EmailAnalysisResult`.
- Create suggested AI reply drafts in `pending_review`.
- Create follow-up tasks.

Blocked:
- Sending generated replies.
- Automatic replies.
- Auto-approving high-risk drafts.
- Writing HubSpot.
- Letting OpenClaw contact the customer.
- Running real OpenClaw tasks.

All generated replies are suggestions, not sent email.

High-risk email analysis must:
- keep `human_approval_required=true`
- create only `pending_review` drafts
- write Activity Timeline audit records
- stay visible for human review

## Routing Policy Management Safety

Routing policy management is mock-only in the current phase.

Allowed:
- Activate or deactivate a mock policy.
- Toggle `requires_human_approval`.
- Adjust `risk_level_limit`.
- View fallback agents and matching logic.

Blocked:
- Enabling high-risk auto-execution.
- Persisting policy changes to a real database.
- Calling real OpenClaw, HubSpot, email, or social APIs from policy actions.

Policy mutations must:
- Return `MutationResult<AgentRoutingPolicy>`.
- Preserve blocked reasons.
- Write Activity Timeline records.
- Keep inactive policies out of router matching.

## Activity Timeline Audit Safety

Activity Timeline is the audit view for mock operations and blocked safety decisions.

Audit records should preserve:
- `entity_type`
- `entity_id`
- `entity_label`
- `action`
- `result`
- `reason`
- `blockedBy`
- `riskLevel`
- `requiresHumanApproval`
- actor information
- related agent, policy, task, lead, customer, email, draft, and sync IDs when available
- metadata JSON when useful

The audit view may filter by safety dimensions, but it must not trigger real external actions.

Blocked high-risk operations must remain visible with reason and human approval status.

## Phase 28 Email Approval and Manual Handoff Safety

Email Approval Workspace actions remain local, mock, and human-review-only.

Allowed:
- Create an Email Approval Workspace item from an email analysis result.
- Mark a draft as `needs_revision`.
- Approve a low-risk draft as `approved_for_manual_send`.
- Add reviewer notes.
- Skip a review item.
- Generate HubSpot manual handoff copy blocks.
- Mark a local handoff card as copied, manually entered, or skipped.

Blocked:
- Sending email.
- Automatic replies.
- Treating `approved_for_manual_send` as `sent`.
- Writing HubSpot through API.
- Creating HubSpot dry-run or controlled-write sync.
- Connecting HubSpot tokens.
- Letting OpenClaw contact customers.
- Directly approving high-risk drafts for manual send.

High-risk drafts must stay in `pending_review` or move to `needs_revision`. A blocked high-risk approval attempt must return `MutationResult.status="blocked"`, include a reason, set `requiresHumanApproval=true`, and write Activity Timeline.

HubSpot Manual Handoff is copy-text only. Copy buttons may update local mock state and audit records, but they must not call Clipboard-dependent external services, HubSpot APIs, or any CRM write path.

## Phase 29 Manual Email Send / Export Safety

Manual email send/export is a local approval workflow. It does not send email.

Allowed:
- Create a `ManualEmailSendRecord` only from a low-risk `approved_for_manual_send` workspace item.
- Copy draft fields locally.
- Export mock/plain-text or markdown draft blocks locally.
- Let a user mark an email as manually sent after they confirm they sent it in their own mailbox.
- Create a post-send follow-up task.

Blocked:
- Gmail Send API.
- Outlook Send API.
- Automatic replies.
- Any system-triggered outbound message.
- HubSpot writes.
- Creating a manual send record from `pending_review`, `needs_revision`, `skipped`, `blocked`, or high-risk items.
- Treating local `manually_sent` as proof of system delivery.

Every manual send action must write Activity Timeline metadata with:
- `manual_send_record_id`
- `draft_id`
- `email_message_id`
- `to_email`
- `subject`
- `send_status`
- `manually_sent_at` when available
- `follow_up_task_id` when available
- `real_email_sent=false`

## Gmail Read-only Real Test Safety

The Gmail real test is read-only only.

Allowed scope:
- `https://www.googleapis.com/auth/gmail.readonly`

Forbidden scopes:
- `https://www.googleapis.com/auth/gmail.send`
- `https://www.googleapis.com/auth/gmail.modify`
- `https://mail.google.com/`

The Gmail read-only fetch script may:
- complete OAuth for read-only access
- read the latest 10 Gmail messages
- write local fetched message data into the existing Matched Emails data path
- write local fetch log and Activity Timeline data

The Gmail read-only fetch script must not:
- send email
- modify email
- delete email
- mark read or unread
- auto-reply
- write HubSpot
- trigger OpenClaw customer contact
- commit credentials or tokens
