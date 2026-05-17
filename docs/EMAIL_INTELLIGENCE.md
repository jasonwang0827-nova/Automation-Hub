# Email Intelligence

## Purpose

Email Intelligence analyzes messages across multiple Gmail, Outlook, IMAP, and client mailbox accounts.

It supports classification, summarization, lead detection, draft generation, and risk flagging.

## Multi-Mailbox Support

The system must support multiple mailbox accounts. Each message must retain:
- Provider
- `mail_account_id`
- `source_account_id`
- `business_unit_id`
- `client_id`
- Thread ID
- Message ID
- Sender
- Recipients
- Timestamp
- Direction
- Sync status

Mailbox accounts should be stored in `mail_accounts`:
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

## Email Analysis

Email Intelligence may identify:
- New lead
- Existing customer
- Sales inquiry
- Support request
- Complaint
- Payment question
- Refund or replacement request
- Pricing question
- Discount request
- Inventory question
- Legal or contractual risk
- Follow-up needed

## Draft Generation

AI may generate email drafts, but before Phase 1 completion:
- Drafts must not be sent automatically.
- Every outgoing email must be approved by a human.
- Sensitive drafts must show risk flags.

## Sensitive Content Rules

Human confirmation is always required for drafts involving:
- Prices
- Discounts
- Inventory
- Payment
- Refunds
- Replacements
- Compensation
- Complaints
- Legal risk
- Contractual commitments

## Lead Creation From Email

Emails may create or update Lead Inbox records when they include:
- New inquiry
- Buying signal
- Contact information
- Company information
- Request for quote
- Request for meeting
- Complaint or escalation

## Logging

Email analysis must log:
- `mail_account_id`
- `source_account_id`
- `business_unit_id`
- `client_id`
- Message ID
- Analysis result
- Draft ID when generated
- Approval status
- Risk flags
- Human reviewer when applicable

## Phase 25 Read-only Fetch Flow

Current email intake is read-only and mock/dry-run bounded.

Flow:
1. Validate mailbox preflight.
2. Fetch mock messages through `fetchMessagesReadOnly(accountId, options)`.
3. Deduplicate by provider `message_id` and `thread_id`.
4. Save unique inbound messages into `email_messages`.
5. Write `MailFetchLog`.
6. Write Activity Timeline audit entries.

The mock email adapter does not connect to Gmail, Outlook, or IMAP. It returns mock inbound messages for the configured mailbox profiles.

High-risk messages, including pricing, discount, inventory, payment, refund, replacement, complaint, and legal-risk content, are saved with `human_approval_required=true` and must stay in review. They cannot trigger automatic replies.

Blocked or failed fetches must record:
- Account ID and provider.
- Fetch status.
- Fetched, saved, and duplicate counts.
- `read_only=true`
- `send_enabled=false`
- `real_send_enabled=false`
- Blocked reason or error message.

## Phase 26 Email Intake Mapping

Read-only inbound `email_messages` can now be processed by a mock Email Intake rule engine.

Current mock rule categories:
- `price list`, `wholesale`, `quote`, `catalog` -> lead candidate and `email_analysis` task.
- `PO`, `purchase order`, `reorder` -> high-priority order signal style review.
- `wrong item`, `missing item`, `complaint`, `refund`, `replacement`, `payment`, `inventory`, `discount` -> high-risk human approval.
- `tracking`, `shipment`, `shipping` -> shipping issue classification.
- `sample`, `product test`, `testing` -> sample follow-up.

Mapping flow:
1. Match an inbound read-only email against active `EmailIntakeRule` records.
2. Extract a `CustomerCandidate`.
3. Create a Lead and Lead Inbox item.
4. Create a pending `email_analysis` automation task.
5. Write an `EmailIntakeProcessingLog`.
6. Write Activity Timeline audit records.

This mapping does not send email, does not auto-reply, and does not write HubSpot. High-risk email only creates reviewable evidence and human-approval-gated work.

## Phase 27 Email Analysis Routing and Draft Generation

Pending `email_analysis` tasks can now move through a mock analysis workflow.

Flow:
1. Route pending `email_analysis` task to `nova` through the active mock routing policy.
2. Run mock/controlled dry-run analysis only.
3. Convert the dry-run result into `EmailAnalysisResult`.
4. Generate a suggested reply draft with `draft_status=pending_review`.
5. Generate a follow-up task based on the analysis category.

Generated draft rules:
- Drafts are suggestions only.
- Drafts are never sent.
- Drafts default to `pending_review`.
- High-risk drafts require human approval and cannot be auto-approved.

Follow-up defaults:
- Quote / wholesale inquiry: 3 days.
- Sample / product test: 7 days.
- Complaint / wrong item / missing item: 1 day.
- PO / reorder: 1 day.
- Shipping / tracking: 2 days.

This phase still does not send email, auto-reply, write HubSpot, contact customers through OpenClaw, or persist to a real database.

## Phase 28 Email Approval Workspace

Email analysis output now moves into an operator-facing Email Approval Workspace.

The workspace keeps the complete review packet together:
- Source Email
- Customer Candidate
- Lead Inbox metadata
- Email Analysis Summary
- Suggested Action
- Reply Draft
- Follow-up Task
- HubSpot Manual Handoff Card

Approval statuses:
- `pending_review`
- `needs_revision`
- `approved_for_manual_send`
- `skipped`
- `blocked`

`approved_for_manual_send` means the draft can be manually copied or sent by a human outside Automation Hub. It is not a sent email state and must not trigger automatic sending.

High-risk drafts cannot move directly to `approved_for_manual_send`. They must remain in human review or be marked `needs_revision`.

The workspace does not send email, does not auto-reply, does not write HubSpot, and does not persist to a real database.

## Phase 29 Manual Email Approval Send / Export

Email Approval Workspace now supports a manual send/export loop without any email sending API.

Manual send statuses:
- `not_ready`
- `ready_for_manual_send`
- `copied`
- `exported`
- `manually_sent`
- `skipped`
- `blocked`

Flow:
1. A low-risk workspace item is approved as `approved_for_manual_send`.
2. Automation Hub creates a `ManualEmailSendRecord`.
3. The operator can copy the draft or export a local mock draft block.
4. The operator manually sends the email outside Automation Hub.
5. The operator marks the record as `manually_sent` locally.
6. Automation Hub can create a post-send follow-up task.
7. Every step writes Activity Timeline.

Important safety meaning:
- Copying is not sending.
- Exporting is not sending.
- `manually_sent` is a user-confirmed local status only.
- Timeline metadata must keep `real_email_sent=false`.

High-risk items cannot create manual send records. Pending-review items cannot create manual send records.
