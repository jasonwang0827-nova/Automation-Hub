# OpenClaw Execution SOP

## Purpose

This SOP describes how OpenClaw should operate Automation Hub in future supervised runs.

Current boundary:
- OpenClaw must not contact customers.
- OpenClaw must not send email.
- OpenClaw must not write HubSpot.
- OpenClaw must not run real external tasks unless a future explicit approval phase enables it.

## SOP 1: Start the Automation Hub UI

From the project root:

```bash
cd "/Users/jason/Nova/Automation Hub"
npm install
npm run dev
```

Open the Vite URL shown in terminal.

Expected result:
- Dashboard loads.
- System Health shows safe mock/read-only boundaries.
- Email send, HubSpot write, OpenClaw real execution, and database persistence remain disabled.

## SOP 2: Verify Safety Before Work

Open:

```text
docs/MVP_SAFETY_CHECKLIST.md
```

Confirm:
- Email send disabled.
- HubSpot write disabled.
- OpenClaw real execution disabled.
- Database persistence disabled.
- High-risk approval required.
- Activity Timeline enabled.

If any item fails, stop work.

## SOP 3: Gmail Read-only Token Setup

Only use this when instructed by the user.

Run:

```bash
npm run gmail:auth
```

Rules:
- Use only `https://www.googleapis.com/auth/gmail.readonly`.
- Do not request send/modify/mail scopes.
- Save token only to `secrets/gmail-token.json`.
- Do not print or commit token contents.

## SOP 4: Gmail Read-only Fetch

Run:

```bash
npm run gmail:fetch
```

Expected result:
- Latest 10 Gmail messages are read.
- Messages are written to `src/data/gmailReadOnlyMessages.ts`.
- Matched Emails can display them after UI reload.

Forbidden:
- Sending email.
- Modifying email.
- Deleting email.
- Marking read/unread.
- Auto-reply.

## SOP 5: Process Email to Lead Inbox

In UI:
1. Open Matched Emails.
2. Select an inbound email.
3. Click Process to Lead Inbox.
4. Confirm Lead Inbox item and `email_analysis` task are created.

High-risk messages must stay human-approval-gated.

## SOP 6: Run Email Analysis Dry-run

In UI:
1. Open Automation Tasks.
2. Route pending `email_analysis` task to `nova`.
3. Run email analysis dry-run.
4. Generate Email Analysis Result.
5. Generate reply draft.
6. Generate follow-up task.

OpenClaw must not execute real customer-facing actions.

## SOP 7: Prepare Approval Workspace

In UI:
1. Open AI Draft Review.
2. Add email-analysis draft to Email Approval Workspace.
3. Open Email Approval Workspace.
4. Review Source Email, Candidate, Lead Inbox, Analysis, Draft, Follow-up, and Handoff sections.

For high-risk items:
- Do not approve for manual send.
- Request revision or keep pending review.

## SOP 8: HubSpot Manual Handoff

In Email Approval Workspace:
1. Generate HubSpot Manual Handoff Card.
2. Copy Contact / Company / Note / Task / Deal blocks.
3. User manually enters them in HubSpot.
4. Mark local handoff as manually entered.

Forbidden:
- HubSpot API write.
- HubSpot token use.
- Direct OpenClaw-to-HubSpot update.

## SOP 9: Manual Email Send / Export

In Email Approval Workspace:
1. Approve low-risk draft for manual send.
2. Prepare manual email send.
3. Copy or export the draft.
4. User manually sends from Gmail/Outlook.
5. Mark local record as manually sent.
6. Create post-send follow-up.

Forbidden:
- Gmail Send API.
- Outlook Send API.
- Automatic reply.
- System-sent email.

## SOP 10: Audit the Run

Open Activity Timeline.

Check for:
- Gmail read-only fetch actions.
- Email mapping actions.
- Email analysis dry-run actions.
- Approval workspace actions.
- HubSpot handoff actions.
- Manual email copy/export/send marking actions.
- `real_email_sent=false` metadata on manual send actions.

If any real external write is detected, stop and report immediately.

## SOP 11: End of Trial Run

Before stopping:
1. Review Follow-up Tasks.
2. Review Dashboard counts.
3. Review Activity Timeline blocked/high-risk items.
4. Document any confusing UI or workflow issue.

Do not clean secrets, tokens, or generated data unless the user explicitly instructs it.
