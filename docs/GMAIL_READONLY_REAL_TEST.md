# Gmail API Read-only Real Test

## Purpose

This document explains the Gmail read-only real test path.

The test is intentionally limited to:

```text
https://www.googleapis.com/auth/gmail.readonly
```

Forbidden scopes:
- `https://www.googleapis.com/auth/gmail.send`
- `https://www.googleapis.com/auth/gmail.modify`
- `https://mail.google.com/`

## Credentials

Expected local files:

```text
/Users/jason/Nova/Automation Hub/secrets/gmail-oauth-credentials.json
/Users/jason/Nova/Automation Hub/secrets/gmail-token.json
```

The `secrets/` directory is gitignored and must not be committed.

## First OAuth Authorization

Run:

```bash
npm run gmail:auth
```

The command prints a Google OAuth URL.

Steps:
1. Open the URL in a browser.
2. Approve the read-only Gmail scope only.
3. Copy the returned authorization code.
4. Paste the code into the terminal prompt.
5. The token is saved to:

```text
/Users/jason/Nova/Automation Hub/secrets/gmail-token.json
```

## Fetch Recent 10 Gmail Messages

After token creation, run:

```bash
npm run gmail:fetch
```

The script:
- Reads the latest 10 Gmail messages.
- Uses Gmail metadata/snippet reads only.
- Writes fetched messages into:

```text
/Users/jason/Nova/Automation Hub/src/data/gmailReadOnlyMessages.ts
```

After the file is updated, restart or refresh the Vite UI. The messages appear in Matched Emails through the existing mock/storage data flow.

## Safety Guarantees

The Gmail read-only scripts do not:
- Send email.
- Modify email.
- Delete email.
- Mark read or unread.
- Auto-reply.
- Write HubSpot.
- Trigger OpenClaw customer contact.

Activity Timeline data written by the fetch script includes:
- `read_only=true`
- `send_enabled=false`
- `real_send_enabled=false`
- the allowed Gmail scope

## Trial Workflow

1. Run `npm run gmail:auth` once.
2. Run `npm run gmail:fetch`.
3. Start the UI with `npm run dev`.
4. Open the local Vite URL.
5. Go to Matched Emails.
6. Process relevant messages to Lead Inbox.
7. Continue the normal MVP flow through dry-run analysis, draft review, manual handoff, manual send/export, and follow-up.
