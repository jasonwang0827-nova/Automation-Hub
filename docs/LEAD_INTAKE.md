# Lead Intake

## Purpose

Lead Intake receives customer and lead signals from every supported source and moves them into a normalized Lead Inbox workflow.

## Supported Sources

Lead Intake must support:
- Manual CRM entry
- OpenClaw automatic discovery
- Gmail
- Outlook
- Multiple client inboxes
- WhatsApp
- Instagram
- Facebook
- Reddit
- Website forms
- CSV or Excel imports
- HubSpot sync

## Intake Record Requirements

Each intake record should include:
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
- External source ID when available
- Raw payload reference or import batch reference
- Received timestamp
- Candidate person fields
- Candidate company fields
- Candidate contact channels
- Message or context summary
- Deduplication status
- AI analysis status
- Approval status
- Routing status

These fields must be present even when the source is not HubSpot. HubSpot must never be assumed to be the only customer source.

## Business Context

Every lead and customer should belong to a `business_unit_id` and may belong to a `client_id`.

Supported contexts include:
- Internal Cyberskin B2B business
- Agency clients
- Future service clients

## Lead Inbox

The Lead Inbox is the operator-facing queue for intake review.

It must support:
- New unreviewed leads
- Duplicate candidates
- Needs human approval
- Ready for agent routing
- Ready for HubSpot sync
- Rejected or archived items
- Failed intake or sync items

## Deduplication

Deduplication should classify matches as:
- Exact match
- Strong candidate
- Weak candidate
- No match
- Needs human review

Low-confidence merges must not be automatic.

## Scoring and AI Analysis

AI may score leads based on:
- Intent
- Urgency
- Fit
- Source quality
- Company relevance
- Prior engagement
- Risk flags

AI analysis must explain its reasoning in concise operational language. AI scores should be treated as decision support, not final authority.

## Task Dispatch From Intake

Lead Intake may create `automation_tasks` for enrichment, deduplication review, email classification, social analysis, draft generation, human approval, or HubSpot sync preparation.

Tasks should carry source and business context:
- `source_type`
- `source_account_id`
- `customer_id`
- `lead_id`
- `email_message_id`
- `priority`
- `risk_level`
- `human_approval_required`

## Intake Safety

Lead Intake must not cause automatic external responses in early phases.

Any intake item involving pricing, discount, inventory, payment, refund, replacement, compensation, complaint, or legal risk must be flagged for human confirmation.

## Phase 26 Email to Lead Inbox Mapping

Inbound read-only email can be mapped into Lead Inbox through the mock Email Intake rule engine.

The mapping preserves:
- source email message id
- source account id
- source platform
- business unit and client
- matched rule id
- matched keywords
- risk level
- human approval requirement
- customer candidate id

Generated records:
- `CustomerCandidate`
- Lead
- Lead Inbox item
- pending `email_analysis` automation task
- `EmailIntakeProcessingLog`
- Activity Timeline audit entries

High-risk email remains in human review. Mapping must not create approved drafts, send email, write HubSpot, or contact the customer.
