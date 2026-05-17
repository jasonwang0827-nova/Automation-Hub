# Multi-Account Strategy

## Purpose

Automation Hub must support multiple connected accounts across email, social, CRM, and agent systems.

## Account Types

Supported account categories include:
- Gmail accounts
- Outlook accounts
- Customer mailbox accounts
- WhatsApp accounts
- Instagram accounts
- Facebook accounts
- Reddit accounts
- HubSpot account
- OpenClaw agent identities

## Email Account Requirements

Each mailbox account must be stored in `mail_accounts`:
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

## Multiple Customer Mailboxes

Customer mailbox accounts must be treated as separate sources. Messages from one account must not be merged into another account's identity or sending policy unless explicitly configured.

Every mailbox must belong to a `business_unit_id` and may belong to a `client_id`.

Supported business contexts:
- Internal Cyberskin B2B business
- Agency clients
- Future service clients

## Sending Restrictions

Before Phase 1 completion:
- No account may auto-send email.
- AI may generate drafts only.
- Human approval is required before sending any email.

Even after later phases, sensitive content still requires manual confirmation.

## Account-Level Policy

Routing and approval can vary by account:
- Some accounts may allow draft generation.
- Some accounts may be read-only.
- Some accounts may be restricted to manual review.
- Some accounts may be eligible for HubSpot sync.
- Some accounts may route to specific OpenClaw agents.
- Some accounts may be limited to a specific business unit or client.

## Audit Requirements

Every account action must log:
- Account ID
- Provider
- Actor
- Action
- Timestamp
- External message or record ID when available
- Approval reference when required

## Phase 25 Read-only Mailbox Foundation

Automation Hub now models `MailAccountProfile` records for read-only mailbox intake.

Current mock profiles:
- `Cyberskin Sales Gmail` (`gmail`, `jason.wang@cyberskin.com`)
- `Client Demo Outlook` (`outlook`, `sales@client-demo.com`)
- `Mock Support Inbox` (`mock`, `support@example.com`)

Each profile records:
- Provider, email address, owner, business unit, and optional client.
- `read_only_enabled`
- `send_enabled=false`
- `real_send_enabled=false`
- OAuth/sync status.
- Last fetch status and timestamp.

Read-only fetch is allowed only after preflight confirms:
- The account exists.
- The account is `active`.
- `read_only_enabled=true`.
- `send_enabled=false`.
- `real_send_enabled=false`.
- `enableRealEmailSend=false`.

Any send or reply attempt remains blocked and must write Activity Timeline audit records.
