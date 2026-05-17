# Agent Routing

## Purpose

Agent Router and Task Dispatcher coordinate work between humans, OpenClaw agents, draft queues, and HubSpot synchronization.

## Supported Agents

Automation Hub must support multiple OpenClaw agents, including examples such as:
- `nova`
- `nina`
- `email-agent`
- `social-agent`
- `hubspot-agent`

Agent names are configurable and should not be hardcoded into business logic.

Agents must be stored in `automation_agents`:
- `id`
- `agent_name`
- `agent_type`: `openclaw` or `other`
- `workspace_path`
- `capabilities`
- `status`
- `business_unit_id`
- `client_id`
- `last_seen_at`

## Agent Role

OpenClaw agents are collectors and executors. They are not the final database for customers, leads, approvals, or CRM sync records.

## Routing Inputs

Routing decisions may use:
- Source type
- `source_account_id`
- Lead score
- Intent
- Language
- Region
- Customer status
- Risk flags
- Required capability
- `task_type`
- Agent capabilities
- `business_unit_id`
- `client_id`
- Account ownership
- Agent availability
- Agent status
- Priority
- Risk level
- Human owner
- HubSpot sync status

## Task Types

Task Dispatcher may create tasks for:
- Lead research
- Email classification
- Draft reply generation
- Social signal collection
- Company enrichment
- Deduplication review
- Human approval
- HubSpot sync preparation
- Follow-up reminders

## Automation Tasks

Dispatched work must be stored in `automation_tasks`:
- `id`
- `task_type`
- `task_status`
- `assigned_agent_id`
- `source_type`
- `source_account_id`
- `customer_id`
- `lead_id`
- `email_message_id`
- `priority`
- `risk_level`
- `payload_json`
- `result_json`
- `error_message`
- `human_approval_required`
- `created_at`
- `started_at`
- `completed_at`

## Approval Gates

Tasks must be routed to humans when they involve:
- Price
- Discounts
- Inventory
- Payment
- Refunds
- Replacements
- Compensation
- Complaints
- Legal risk
- Contractual commitments
- Low-confidence identity merges
- External sending before Phase 1 completion

## Phase 9 Mock Routing Rules

Phase 9 mock routing used deterministic `task_type` to agent-name rules.

## Phase 10 Configurable Mock Routing Policies

Current mock routing is driven by `agent_routing_policies`, not hardcoded service maps.

Each policy includes:
- `id`
- `policy_name`
- `task_type`
- `preferred_agent_name`
- `fallback_agent_names`
- `business_unit_id`
- `client_id`
- `priority`
- `risk_level_limit`
- `allow_high_risk_auto_execute`
- `requires_human_approval`
- `status`
- `created_at`
- `updated_at`

Active mock policies currently model:

- `email_analysis` -> `nova`
- `reply_draft` -> `nova`
- `lead_enrichment` -> `nina`
- `customer_research` -> `nina`
- `hubspot_sync_review` -> `hubspot-agent`
- `social_lead_capture` -> `social-agent`
- `weekly_report` -> `report-agent`
- `whatsapp_followup` -> `whatsapp-agent`

Before assignment, the router must verify:
- An active policy matches the task.
- The mapped agent exists.
- The agent status is active for the mock phase, represented as `online`.
- The agent capabilities include the task type.
- The agent `business_unit_id` matches the task business context.
- The agent `client_id` matches the task client context, unless the agent is global with `client_id: null`.
- The task priority matches the policy, unless the policy priority is `any`.
- The task risk level does not exceed `risk_level_limit`.
- High-risk or human-approval-required tasks are not auto-executed.

If no eligible agent is available, the router returns a blocked `MutationResult` with:
- `status: "blocked"`
- `allowed: false`
- `blockedBy: "permission"` or `blockedBy: "lifecycle"`
- `reason: "没有可用的 agent 处理该任务"`

If no active policy matches, the router returns:

`没有可用的 routing policy 处理该任务`

`allow_high_risk_auto_execute` must remain `false` in the current mock phase.

## Phase 11 Routing Policy Management UI

Settings / Rules exposes mock routing policy management.

Operators can inspect:
- Policy name
- Task type
- Preferred agent
- Fallback agents
- Business unit
- Client scope
- Priority
- Risk level limit
- High-risk auto-execution flag
- Human approval flag
- Active or inactive status
- Matching explanation

Supported mock policy actions:
- Activate policy.
- Deactivate policy.
- Toggle `requires_human_approval`.
- Cycle `risk_level_limit`.
- View fallback agents.
- Attempt high-risk auto-execution enablement.

All policy actions are in-memory mock mutations and must write Activity Timeline entries.

`allow_high_risk_auto_execute` cannot be enabled in the current phase. Attempts must return blocked feedback.

## Mock Execution

The mock execution flow is:

`pending -> assigned -> running -> completed`

The failure flow is:

`pending / assigned / running -> failed`

Mock execution writes:
- `automation_tasks.assigned_agent_id`
- `automation_tasks.task_status`
- `automation_tasks.started_at`
- `automation_tasks.completed_at`
- `automation_tasks.result_json` using the `OpenClawTaskResult` JSON contract
- Activity Timeline entries
- Per-page MutationResult feedback in the UI

Before mock execution, Automation Hub builds an `OpenClawTaskPayload` containing task identity, agent identity, business context, target records, source metadata, instructions, and safety rules.

OpenClaw result statuses:
- `success`: mock execution completed and wrote a structured result.
- `dry_run`: dry-run placeholder output only.
- `blocked`: execution was blocked by safety or boundary rules.
- `failed`: execution failed and requires review.

High-risk tasks and human-approval-required tasks must not auto-execute. They may be assigned for review, but execution must be blocked.

## High-Risk Task Handling

If a task has `risk_level: "high"` or `human_approval_required: true`, the router must not auto-execute it.

The task may be assigned for review, but mock execution must return blocked with:

`高风险任务需要人工审批，不能自动执行`

## Router Logging

Every routing decision must log:
- Input record
- Matching rule
- Selected target
- Reason
- Risk flags
- Approval requirement
- `business_unit_id`
- `client_id`
- Timestamp

## Failure Handling

Failed agent tasks should return to a reviewable queue with:
- Error status
- Agent name
- Retry count
- Last error summary
- Recommended next action
