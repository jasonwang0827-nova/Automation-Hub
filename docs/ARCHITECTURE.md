# Automation Hub Architecture

## System Overview

Automation Hub is organized around intake, normalization, intelligence, routing, approval, execution, and CRM synchronization.

High-level flow:

1. Source connectors ingest signals from email, social, forms, imports, OpenClaw, manual CRM entry, and HubSpot.
2. Lead Intake normalizes each signal into a lead event.
3. Deduplication links events to candidate leads, customers, contacts, and companies.
4. AI Analysis scores, summarizes, classifies, and recommends next actions.
5. Agent Router / Task Dispatcher assigns work to humans, OpenClaw agents, email draft queues, or sync queues.
6. Human approval gates review sensitive actions and all external messages during early phases.
7. HubSpot Sync Queue writes approved CRM records and logs results.

Automation Hub is the central orchestration layer. Do not design the system as if HubSpot is the only customer source, as if there is only one mailbox, or as if there is only one OpenClaw agent.

## Logical Components

### Environment Mode and Factories

Automation Hub uses an explicit environment mode so runtime wiring can be reviewed before any real integration is introduced.

Current supported modes:
- `mock`: default mode. Uses mock repository and mock adapters.
- `dry_run`: reserved placeholder mode. It still uses mock data and mock adapters while reporting dry-run status.
- `real_disabled`: reports real integrations as disabled and must not execute real external operations.

There is intentionally no `real` mode in the current phase.

Repository creation goes through `createAutomationHubRepository(mode)`.

Adapter creation goes through:
- `createEmailAdapter(mode)`
- `createOpenClawAdapter(mode)`
- `createHubSpotAdapter(mode)`

All real integration feature flags default to disabled. The factory layer must not bypass workflow guards, approval rules, HubSpot Sync Queue, or OpenClaw routing boundaries.

### System Health and Environment Audit

System Health is the central view for environment audit state.

It shows:
- Current environment mode.
- Repository mode.
- Adapter factory modes.
- Feature flag state.
- Integration health.
- Mock boundary status.
- Whether real operations, database persistence, email sending, HubSpot sync, or OpenClaw execution are enabled.

`auditSystemHealth()` writes an Activity Timeline record with:
- `action: system_health_audit`
- `entity_type: system`
- environment mode
- real operation status
- disabled real operations
- enabled feature flags
- adapter modes

If any real external operation flag is enabled in a future configuration, the audit must return a blocked high-risk result requiring human approval.

### Source Connectors

Source connectors collect inbound events from:
- Manual CRM entry
- OpenClaw agents
- Gmail accounts
- Outlook accounts
- Multiple client inboxes
- WhatsApp
- Instagram
- Facebook
- Reddit
- Website forms
- CSV or Excel imports
- HubSpot

Every connector must preserve source metadata, including `source_type`, `source_platform`, `source_account_id`, external IDs, timestamps, and raw payload references.

### Business Context

The architecture must support multiple business contexts:
- Internal Cyberskin B2B business
- Agency clients
- Future service clients

Core context tables:
- `business_units`
- `clients`

Every mailbox, lead, customer, task, and agent should be able to belong to a `business_unit_id` and optionally a `client_id`.

### Required Core Tables

#### `mail_accounts`

Mailboxes must be represented as first-class records:
- `id`
- `account_name`
- `provider`: `gmail`, `outlook`, or `imap`
- `email_address`
- `owner_type`: `internal` or `client`
- `owner_id`
- `business_unit_id`
- `client_id`
- `oauth_status`
- `sync_status`
- `sync_frequency_minutes`
- `last_sync_at`

#### `automation_agents`

Agents must be represented as first-class records:
- `id`
- `agent_name`
- `agent_type`: `openclaw` or `other`
- `workspace_path`
- `capabilities`
- `status`
- `business_unit_id`
- `client_id`
- `last_seen_at`

Example agents:
- `nova`
- `nina`
- `email-agent`
- `social-agent`
- `hubspot-agent`

#### `automation_tasks`

Agent and automation work must be represented as tasks:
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

### Lead Intake Service

Responsibilities:
- Receive source events.
- Normalize payloads.
- Validate minimum identity fields.
- Create intake records.
- Trigger deduplication and AI analysis.
- Send items to the Lead Inbox.

Every lead or customer intake record must track:
- `source_type`
- `source_platform`
- `source_account_id`
- `created_by_type`
- `created_by_id`
- `import_batch_id`
- `confidence_score`
- `duplicate_check_status`
- `business_unit_id`
- `client_id`

### Identity and Deduplication

Deduplication should compare:
- Email addresses
- Phone numbers
- Domain names
- Company names
- Social handles
- External CRM IDs
- Message threads
- Import batch IDs

Deduplication must support uncertain matches. Low-confidence matches should require human review.

### AI Analysis

AI analysis may produce:
- Summary
- Lead score
- Intent classification
- Urgency
- Risk flags
- Suggested reply draft
- Suggested task
- Suggested HubSpot mapping

AI output is advisory unless explicitly approved by a human or allowed by a later policy.

### Agent Router / Task Dispatcher

The router decides where work goes:
- Human user
- OpenClaw agent
- Email draft queue
- Social response draft queue
- HubSpot Sync Queue
- Manual review queue

Routing decisions must be logged with rule, reason, input context, target, priority, risk level, `business_unit_id`, and `client_id`.

The router must assign tasks to agents based on:
- `task_type`
- Agent capabilities
- `business_unit_id`
- `client_id`
- Account ownership
- Agent status
- Priority
- Risk level

### Approval Layer

Approval gates must block:
- All auto-send behavior before Phase 1 completion.
- Price, discount, inventory, payment, compensation, complaint, and legal-risk content.
- Destructive CRM updates.
- Low-confidence deduplication merges.
- New agent capabilities that affect external systems.

### HubSpot Sync Queue

The queue owns outbound HubSpot writes for Contact, Company, Deal, Task, and Note.

It must support:
- Pending
- Needs approval
- Approved
- Syncing
- Synced
- Failed
- Skipped
- Retrying

### Audit and Logs

The system must log:
- Intake events
- Deduplication decisions
- AI outputs
- Routing decisions
- Human approvals
- Agent task assignments
- Draft generation
- HubSpot sync attempts
- External connector errors

## Data Boundary

Automation Hub stores operational lead intelligence and workflow state.

HubSpot stores formal CRM state.

OpenClaw agents do not own final customer records.

Source of truth:
- Automation Hub is the source of truth for raw leads, multi-source intake, email and social processing, AI analysis, drafts, approval states, OpenClaw task logs, and sync logs.
- HubSpot is the source of truth for official CRM Contact, Company, Deal, Task, and Note records.
- OpenClaw agents are executors and collectors, not the final source of truth.
