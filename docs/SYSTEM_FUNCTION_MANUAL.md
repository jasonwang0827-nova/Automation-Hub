# Automation Hub System Function Manual

## System Position

Automation Hub is the central operations layer for:
- multi-source lead intake
- read-only mailbox processing
- Lead Inbox review
- email analysis dry-run
- AI reply draft review
- Email Approval Workspace
- HubSpot manual handoff
- manual email send/export tracking
- follow-up tasks
- Activity Timeline audit

Current MVP mode is trial-ready but still bounded:
- no automatic email sending
- no HubSpot API writes
- no real OpenClaw execution
- no real database persistence

## Start the UI

From the project root:

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal.

For a production-style local preview:

```bash
npm run build
npm run preview
```

## Dashboard

Use Dashboard as the daily starting point.

It shows:
- lead counts
- mailbox counts
- task counts
- pending drafts
- high-risk email counts
- email analysis counts
- approval workspace counts
- manual send queue summary
- system health summary

## Mail Accounts

Use Mail Accounts to:
- validate read-only mailbox capability
- run read-only fetch
- view fetch logs
- test that send attempts are blocked

Current real mailbox test support is Gmail read-only only through local scripts.

## Matched Emails

Matched Emails shows inbound messages from mock/read-only storage.

Actions:
- Process to Lead Inbox
- Batch process current account
- View matching rules
- View customer candidate

No outbound email is created from this page.

## Lead Inbox

Lead Inbox contains normalized intake items from manual, mock, and read-only email sources.

It preserves:
- source email
- matched rule
- matched keywords
- risk level
- human approval state
- customer candidate metadata

## Automation Tasks

Automation Tasks shows work items such as `email_analysis`.

For email analysis:
1. Assign or route to `nova`.
2. Run controlled dry-run analysis.
3. Generate Email Analysis Result.
4. Generate reply draft.
5. Generate follow-up task.

OpenClaw remains mock/dry-run bounded.

## AI Draft Review

AI Draft Review shows generated drafts.

Rules:
- Drafts are suggestions.
- Drafts are not sent.
- High-risk drafts require human review.
- Email-analysis drafts can be added to Email Approval Workspace.

## Email Approval Workspace

This is the main human review surface.

It combines:
- Source Email
- Customer Candidate
- Lead Inbox metadata
- Email Analysis Summary
- Reply Draft
- Follow-up Task
- HubSpot Manual Handoff Card
- Manual Email Send section

Reviewer actions:
- approve low-risk draft for manual send
- request revision
- skip item
- add notes
- generate HubSpot manual handoff card
- prepare manual send record
- copy/export draft
- mark manually sent after external manual send
- create post-send follow-up

## HubSpot Manual Handoff

HubSpot is manual handoff only.

Copy blocks:
- Contact
- Company
- Note
- Task
- Deal

Marking a handoff as manually entered only updates local state.

## Manual Email Send / Export

Automation Hub never sends email.

Allowed:
- copy draft content
- export mock draft text
- mark local `manually_sent` after the user manually sends from Gmail/Outlook
- create post-send follow-up

`manually_sent` is local confirmation only and does not mean Automation Hub sent anything.

## Follow-up Tasks

Follow-up Tasks shows:
- analysis-generated follow-ups
- post-manual-send follow-ups
- open, rescheduled, completed, and cancelled work

Use it to track next human action.

## Activity Timeline

Activity Timeline is the audit trail.

Use it to verify:
- blocked operations
- fetch logs
- email mapping
- dry-run analysis
- approval actions
- handoff actions
- manual send/export actions

## System Health

System Health reports:
- environment mode
- feature flags
- disabled real integrations
- adapter modes
- OpenClaw dry-run status
- CLI capability detection
- mock boundary status

Before trials, verify:
- email send disabled
- HubSpot write disabled
- OpenClaw real execution disabled
- database persistence disabled
