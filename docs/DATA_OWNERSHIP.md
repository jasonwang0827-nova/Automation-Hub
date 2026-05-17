# Data Ownership

## Ownership Model

Automation Hub, HubSpot, and OpenClaw agents have different responsibilities.

## Automation Hub Owns

- Lead Intake records
- Lead Inbox status
- Source event metadata
- Deduplication candidates and decisions
- AI summaries, scores, classifications, and risk flags
- Drafts and approval state
- Agent Router rules
- Task Dispatcher assignments
- HubSpot Sync Queue state
- Sync logs and audit trail
- Multi-account connection metadata
- Import batch tracking

Automation Hub is the operational workflow system.

Automation Hub is the source of truth for:
- Raw leads
- Multi-source intake
- Email and social processing
- AI analysis
- Drafts
- Approval states
- OpenClaw task logs
- HubSpot sync logs
- `mail_accounts`
- `automation_agents`
- `automation_tasks`
- `business_units`
- `clients`

## HubSpot Owns

HubSpot is the formal CRM destination for:
- Contact
- Company
- Deal
- Task
- Note

HubSpot IDs should be stored in Automation Hub as external references, not treated as the only identity for a lead or customer.

## OpenClaw Agents Own

OpenClaw agents may own transient execution state for:
- Discovery jobs
- Research runs
- Email analysis jobs
- Social monitoring jobs
- Draft generation jobs
- Follow-up task execution

OpenClaw agents must not be the final database for leads, customers, companies, approvals, or sync history.

OpenClaw agents must not directly update HubSpot unless the work is routed through Automation Hub sync rules and the HubSpot Sync Queue.

## Source Systems Own

Each source system remains the origin for its own raw records:
- Gmail and Outlook own mailbox messages.
- WhatsApp, Instagram, Facebook, and Reddit own platform messages and social metadata.
- Website forms own submitted form payloads until ingested.
- CSV and Excel files own import batch inputs.
- HubSpot owns formal CRM records.

## Identity Rules

Automation Hub must support multiple identifiers per lead or customer:
- Internal Automation Hub ID
- HubSpot Contact ID
- HubSpot Company ID
- Email addresses
- Phone numbers
- Social handles
- External account IDs
- Website form submission IDs
- Import row IDs
- `source_type`
- `source_platform`
- `source_account_id`
- `created_by_type`
- `created_by_id`
- `import_batch_id`
- `business_unit_id`
- `client_id`

No single external ID should be required for all leads.

## Business Unit and Client Ownership

The system must support:
- Internal Cyberskin B2B business
- Agency clients
- Future service clients

Every mailbox, lead, customer, task, and agent should be scoped by `business_unit_id` and may also be scoped by `client_id`.

This prevents cross-client data leakage and allows routing, approval, and sync policies to differ by business context.

## Conflict Rules

When data conflicts:
- Source recency alone is not enough for high-risk fields.
- Human confirmation is required for legal name, company identity, deal value, payment status, complaint status, and compensation records.
- HubSpot should not automatically overwrite Automation Hub intake evidence.
- Automation Hub should not automatically overwrite HubSpot formal CRM fields without an approved sync operation.

## Required Human Control

Human approval is required for all pricing, discount, inventory, payment, refund, replacement, compensation, complaint, and legal-risk messages or records before external communication or sensitive CRM sync.
