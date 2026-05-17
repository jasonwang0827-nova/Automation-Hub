# Adapter Contracts

## Purpose

Adapter contracts define how Automation Hub may interact with email, HubSpot, OpenClaw, and future external systems.

This phase does not connect any real Gmail, Outlook, IMAP, HubSpot, OpenClaw, WhatsApp, or social APIs.

## Shared Adapter Rules

All real adapters must:
- Return structured results, not plain `true` or `false`.
- Support mock mode or dry-run mode.
- Include enough metadata for audit logs and operator review.
- Never bypass Automation Hub safety rules.
- Never perform external side effects from UI code directly.

## Environment Mode and Adapter Factory

Adapters are created through `src/adapters/factory.ts`.

Supported environment modes:
- `mock`: returns mock adapters.
- `dry_run`: returns mock adapters marked as dry-run placeholders.
- `real_disabled`: returns blocked mock adapters and reports real integrations as disabled.

There is no real adapter mode in the current phase.

The adapter factory must not:
- Enable real Gmail, Outlook, IMAP, HubSpot, OpenClaw, WhatsApp, or social API calls.
- Send email.
- Write HubSpot.
- Execute real OpenClaw commands.
- Let OpenClaw update HubSpot directly.

All future real adapters must pass through dry-run behavior before any production write path is considered.

## EmailAdapter

Email adapters may:
- Read mailbox account metadata.
- Read or sync messages through a future approved ingestion flow.
- Preserve `mail_account_id`, `source_account_id`, `business_unit_id`, and `client_id`.

Email adapters must not:
- Automatically send emails.
- Send pricing, discount, inventory, payment, refund, replacement, complaint, or legal-risk replies without human approval.

Real sending must go through a future human-approved send flow. The current mock adapter blocks `sendEmail()`.

## HubSpotAdapter

HubSpot adapters may only be called by the HubSpot Sync Service boundary.

HubSpot writes must:
- Originate from HubSpot Sync Queue records.
- Preserve approval references.
- Return structured sync results.
- Avoid silently overwriting sensitive fields.

The adapter must not be called directly by OpenClaw agents, page components, or generic repository methods.

## OpenClawAdapter

OpenClaw adapters may:
- Read configured Automation Hub agent records.
- Execute tasks dispatched by Automation Hub.
- Return task results, evidence, confidence, and risk flags.

OpenClaw adapters must not:
- Directly update HubSpot.
- Send emails or social messages without an approved external-send flow.
- Treat OpenClaw as the final lead or customer database.

## Current Mock Boundary

Current mock adapters:
- Mark themselves as mock.
- Support dry-run semantics.
- Return blocked structured results for unsafe external actions.
- Do not call real external APIs.
