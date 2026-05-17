# Codex Rules

## Current Task Boundary

For the current documentation task, Codex must only create or update documentation and roadmap files.

Codex must not implement complete product functionality as part of this task.

## Product Direction

Treat the project as Automation Hub, not as a single CRM email module.

Automation Hub includes:
- Multi-source lead intake
- Multi-account email
- Multi-source lead and customer intake
- AI analysis
- OpenClaw agent routing
- Task dispatch
- Draft approval
- HubSpot synchronization
- Audit logs

## Required Concepts

Documentation and future implementation plans must preserve:
- Multi-source customer and lead entry
- Multiple mailbox accounts
- Multiple OpenClaw agents
- Business units and clients
- Agent Router / Task Dispatcher
- Lead Inbox
- HubSpot Sync Queue
- Human approval rules
- No automatic email sending before Phase 1 completion
- Mandatory human confirmation for sensitive commercial, payment, complaint, compensation, inventory, and legal content

## Implementation Guardrails

When future code work begins:
- Prefer small, explicit domain models.
- Keep HubSpot integration behind a sync queue.
- Keep OpenClaw agents behind the Agent Router.
- Keep mailbox accounts separate unless configured otherwise.
- Preserve source metadata for every intake item.
- Every lead/customer intake design must include `source_type`, `source_platform`, `source_account_id`, `created_by_type`, `created_by_id`, `import_batch_id`, `confidence_score`, and `duplicate_check_status`.
- Model mailbox accounts with `mail_accounts`; do not hardcode a single inbox.
- Model agents with `automation_agents`; do not hardcode a single OpenClaw agent.
- Model dispatched work with `automation_tasks`.
- Scope mailboxes, leads, customers, tasks, and agents by `business_unit_id` and optional `client_id`.
- Log routing, approvals, agent tasks, and sync attempts.
- Avoid direct external sends from AI or agents.

## Safety Guardrails

Codex must not introduce behavior that:
- Automatically sends email before Phase 1 completion.
- Automatically sends social messages without approval.
- Quotes or changes price without human confirmation.
- Offers discounts without human confirmation.
- Confirms inventory without human confirmation.
- Confirms payment without human confirmation.
- Offers refunds or replacements without human confirmation.
- Offers compensation without human confirmation.
- Resolves complaints without human confirmation.
- Makes legal or contractual statements without human confirmation.
- Treats OpenClaw as the final customer database.
- Treats HubSpot as the only lead source.
- Assumes there is only one mailbox.
- Assumes there is only one OpenClaw agent.
- Allows OpenClaw agents to directly update HubSpot outside Automation Hub sync rules.
