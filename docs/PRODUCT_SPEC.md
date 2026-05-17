# Automation Hub Product Spec

## Positioning

Automation Hub is an automation center for multi-source leads, customers, email intelligence, AI analysis, OpenClaw agent orchestration, and HubSpot synchronization.

It is not a single CRM email module. HubSpot is the formal CRM destination, not the only source of truth for incoming customers or leads.

## Core Principles

1. HubSpot is a formal CRM export and sync target, not the only customer source.
2. Leads and customers can enter the system from many sources:
   - Manual creation
   - OpenClaw automatic discovery
   - Gmail
   - Outlook
   - Multiple customer mailbox accounts
   - WhatsApp
   - Instagram
   - Facebook
   - Reddit
   - Website forms
   - CSV or Excel imports
   - HubSpot sync
3. The system must support multiple mailbox accounts.
4. The system must support multiple OpenClaw agents, including examples such as `nova`, `nina`, `email-agent`, and `social-agent`.
5. Automation Hub owns lead intake, deduplication, scoring, AI analysis, task dispatch, draft approval, and sync logs.
6. HubSpot owns formal CRM records: Contact, Company, Deal, Task, and Note.
7. OpenClaw agents are collectors and executors, not the final database.

## Primary Users

- Operators who review leads, approve drafts, and supervise automation.
- Sales users who qualify contacts, companies, and deals.
- Admins who connect accounts, configure routing, and audit sync behavior.
- AI and automation maintainers who manage OpenClaw agents and task dispatch rules.

## Core Product Areas

### Lead Inbox

The Lead Inbox is the staging area for all incoming lead and customer signals before formal CRM synchronization.

It must show:
- Source channel and source account.
- Candidate person, company, email, phone, social handle, or website.
- Deduplication status.
- AI score and reasoning summary.
- Recommended next action.
- Assigned owner or assigned agent.
- Approval status for drafts, syncs, and sensitive actions.

### Multi-Account Email

Automation Hub must support multiple Gmail, Outlook, and customer mailbox accounts. Each account must retain identity, permissions, source metadata, and sync state.

Email intelligence should analyze, classify, summarize, and draft responses, but it must not send emails automatically before Phase 1 is complete and explicitly approved.

### Agent Router / Task Dispatcher

The Agent Router assigns work to humans, OpenClaw agents, and integration queues.

It must support:
- Multiple agents.
- Agent capability metadata.
- Routing based on source, intent, risk, priority, account, language, and customer status.
- Human approval gates.
- Retry and failure handling.

### HubSpot Sync Queue

The HubSpot Sync Queue controls outbound CRM writes. It must record queued, approved, synced, failed, skipped, and retried operations.

HubSpot writes should be explicit, auditable, and reversible where possible.

## Non-Goals For Initial Documentation Phase

- Do not implement full feature code.
- Do not build production mailbox sync.
- Do not build HubSpot write automation.
- Do not build OpenClaw execution runtime.
- Do not auto-send email.

## Phase 1 Safety Boundary

Before Phase 1 is complete, Automation Hub must not automatically send emails or external messages.

All content involving price, discounts, inventory, payment, compensation, complaints, legal risk, contractual commitments, or sensitive customer disputes must require human confirmation before any external action.
