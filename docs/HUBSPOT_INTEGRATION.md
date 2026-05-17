# HubSpot Integration

## Role of HubSpot

HubSpot is the formal CRM destination for approved records. It is not the only source of leads or customers.

HubSpot owns:
- Contact
- Company
- Deal
- Task
- Note

## Automation Hub Responsibilities

Automation Hub owns:
- Lead intake before CRM promotion
- Deduplication candidates
- AI analysis
- Human approvals
- HubSpot Sync Queue
- Sync logs

## HubSpot Sync Queue

All HubSpot writes should pass through the HubSpot Sync Queue.

Queue statuses:
- Pending
- Needs approval
- Approved
- Syncing
- Synced
- Failed
- Skipped
- Retrying

## Syncable Objects

Automation Hub may prepare approved sync operations for:
- Contact create or update
- Company create or update
- Deal create or update
- Task create
- Note create

## Approval Requirements

Human approval is required for:
- Creating or updating deal value
- Updating payment-related fields
- Updating legal or complaint-related notes
- Merging uncertain contacts or companies
- Writing sensitive AI-generated summaries
- Any high-impact destructive or overwriting operation

## Conflict Handling

When Automation Hub and HubSpot disagree:
- Preserve both values in the sync review context.
- Show source timestamps and source accounts.
- Do not silently overwrite sensitive fields.
- Require human approval for high-risk changes.

## Logging

Every sync attempt must log:
- HubSpot object type
- Operation
- Payload summary
- Approval reference
- Request timestamp
- Response status
- HubSpot object ID
- Error details when failed

## Phase 28 Manual Handoff Mode

Automation Hub is now explicitly using HubSpot manual handoff for the current phase.

Do not build:
- HubSpot API integration.
- HubSpot dry-run sync.
- HubSpot controlled write.
- HubSpot token handling.
- Automatic HubSpot Contact, Company, Deal, Task, or Note creation.

Allowed behavior:
- Generate a `HubSpotManualHandoffCard`.
- Show Contact, Company, Note, Task, and Deal copy blocks.
- Let a human copy information into HubSpot manually.
- Mark the local handoff card as `copied`, `manually_entered`, or `skipped`.
- Write Activity Timeline audit records.

The manual handoff card contains:
- Contact name and email.
- Company name and website when available.
- Source and lead summary.
- Suggested HubSpot note.
- Suggested HubSpot task.
- Suggested deal name.
- Suggested follow-up date.
- Risk level.

Marking a card as manually entered only updates local mock state. It must not call HubSpot, write HubSpot, or create a HubSpot sync success record.
