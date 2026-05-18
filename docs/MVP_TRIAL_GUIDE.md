# MVP Trial Guide

## Purpose

This guide describes the daily MVP trial workflow for Automation Hub after Phase 29.

The MVP is still mock / read-only / manual-handoff based:
- No Gmail Send API.
- No Outlook Send API.
- No HubSpot API or token.
- No automatic email sending.
- No real database persistence.
- No real OpenClaw execution.

## Daily Trial Flow

### 1. Enter Dashboard

Open the Dashboard first.

Use it to check:
- Current environment safety summary.
- Read-only mailbox status.
- Pending `email_analysis` tasks.
- Pending drafts.
- Email Approval Workspace counts.
- Manual send queue counts.
- Follow-up task counts.

### 2. Fetch Read-only Email

Go to Mail Accounts.

Use:
- Validate read-only capability.
- Read-only fetch email.
- Fetch all active read-only accounts.

The fetch flow only saves inbound mock/read-only messages. It does not send email or create outbound messages.

### 3. Process Matched Emails to Lead Inbox

Go to Matched Emails.

For relevant inbound email:
- Click Process to Lead Inbox.
- Or batch process the current mailbox account.

This creates:
- Customer Candidate
- Lead Inbox item
- pending `email_analysis` automation task
- Activity Timeline records

### 4. Generate `email_analysis` Task

The mapping step creates the `email_analysis` task automatically when an intake rule matches.

Go to Automation Tasks to review pending `email_analysis` work.

### 5. Run Dry-run Analysis

In Automation Tasks:
- Route the `email_analysis` task to `nova`.
- Run email analysis dry-run.
- Generate Email Analysis Result.

This remains controlled dry-run / mock analysis only. No real OpenClaw task is executed.

### 6. Generate Reply Draft

From Automation Tasks:
- Generate reply draft from the analysis result.

The draft is a suggestion only and remains review-gated. It is not sent.

### 7. Enter Email Approval Workspace

Go to AI Draft Review.

For email-analysis drafts:
- Click Join Approval Workspace.

Then open Email Approval Workspace.

The workspace shows:
- Source Email
- Customer Candidate
- Lead Inbox metadata
- Email Analysis Summary
- Suggested Action
- Reply Draft
- Follow-up Task
- HubSpot Manual Handoff Card
- Manual Email Send section

### 8. Generate HubSpot Manual Handoff

In Email Approval Workspace:
- Generate HubSpot Manual Handoff Card.

The card includes copy blocks for:
- Contact
- Company
- Note
- Task
- Deal

### 9. Manually Copy to HubSpot

Copy the handoff blocks and manually enter them in HubSpot.

After entry:
- Mark the handoff as manually entered.

This updates local Automation Hub state only. It does not call HubSpot.

### 10. Copy Email Draft to Gmail / Outlook

For approved low-risk drafts:
- Approve for manual send.
- Prepare manual email send.
- Copy email body or export the mock draft.
- Paste it into Gmail / Outlook manually.

Automation Hub does not send the email.

### 11. Mark `manually_sent`

After you personally send the email in Gmail / Outlook:
- Mark the record as manually sent in Automation Hub.

This is a local user-confirmed status only. It does not prove system delivery and does not call any send API.

### 12. Review Follow-up Tasks

Go to Follow-up Tasks.

Review:
- Follow-ups generated from email analysis.
- Post-manual-send follow-ups.
- Open or rescheduled tasks.

Complete or reschedule tasks as needed.

## Trial Rules

- Use Dashboard and System Health before daily work.
- Treat Activity Timeline as the audit trail.
- Keep high-risk email in human review.
- Do not treat copied/exported drafts as sent.
- Do not treat `manually_sent` as system delivery.
- HubSpot remains manual entry only.
