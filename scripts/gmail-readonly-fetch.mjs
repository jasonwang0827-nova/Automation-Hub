import fs from "node:fs/promises";
import path from "node:path";
import { google } from "googleapis";

const ROOT = process.cwd();
const CREDENTIALS_PATH = path.join(ROOT, "secrets", "gmail-oauth-credentials.json");
const TOKEN_PATH = path.join(ROOT, "secrets", "gmail-token.json");
const OUTPUT_PATH = path.join(ROOT, "src", "data", "gmailReadOnlyMessages.ts");
const ACCOUNT_ID = "mail-profile-cyberskin-sales-gmail";
const ACCOUNT_NAME = "Cyberskin Sales Gmail";
const ACCOUNT_EMAIL = "jason.wang@cyberskin.com";
const BUSINESS_UNIT_ID = "bu-cyberskin-b2b";
const CLIENT_ID = null;
const SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"];
const FORBIDDEN_SCOPES = ["https://www.googleapis.com/auth/gmail.send", "https://www.googleapis.com/auth/gmail.modify", "https://mail.google.com/"];
const SENSITIVE_TERMS = [
  "price",
  "pricing",
  "discount",
  "inventory",
  "payment",
  "refund",
  "replacement",
  "complaint",
  "legal",
  "wrong item",
  "missing item"
];

function now() {
  return new Date().toISOString();
}

function assertReadonlyScopes() {
  const unsafe = SCOPES.filter((scope) => FORBIDDEN_SCOPES.includes(scope));
  if (unsafe.length > 0) throw new Error(`Forbidden Gmail scope configured: ${unsafe.join(", ")}`);
}

async function readOAuthClient() {
  const raw = JSON.parse(await fs.readFile(CREDENTIALS_PATH, "utf8"));
  const client = raw.installed ?? raw.web;
  if (!client) throw new Error("OAuth credentials must contain an installed or web client.");
  return client;
}

async function createGmailClient() {
  assertReadonlyScopes();
  const client = await readOAuthClient();
  const token = JSON.parse(await fs.readFile(TOKEN_PATH, "utf8"));
  const redirectUri = client.redirect_uris?.[0] ?? "http://localhost";
  const oauth2Client = new google.auth.OAuth2(client.client_id, client.client_secret, redirectUri);
  oauth2Client.setCredentials(token);
  return google.gmail({ version: "v1", auth: oauth2Client });
}

function header(headers, name) {
  return headers.find((item) => item.name?.toLowerCase() === name.toLowerCase())?.value ?? "";
}

function parseEmail(value) {
  const match = value.match(/<([^>]+)>/);
  return (match?.[1] ?? value).trim();
}

function riskFor(subject, snippet) {
  const text = `${subject} ${snippet}`.toLowerCase();
  const matched = SENSITIVE_TERMS.filter((term) => text.includes(term));
  return {
    risk_level: matched.length > 0 ? "high" : "low",
    human_approval_required: matched.length > 0,
    risk_flags: matched
  };
}

function escapeTs(value) {
  return JSON.stringify(value, null, 2);
}

async function main() {
  const gmail = await createGmailClient();
  const listed = await gmail.users.messages.list({ userId: "me", maxResults: 10 });
  const messageRefs = listed.data.messages ?? [];
  const fetchedAt = now();
  const emails = [];

  for (const ref of messageRefs) {
    if (!ref.id) continue;
    const message = await gmail.users.messages.get({
      userId: "me",
      id: ref.id,
      format: "metadata",
      metadataHeaders: ["From", "To", "Cc", "Subject", "Date"]
    });
    const payloadHeaders = message.data.payload?.headers ?? [];
    const subject = header(payloadHeaders, "Subject") || "(no subject)";
    const from = parseEmail(header(payloadHeaders, "From"));
    const to = header(payloadHeaders, "To")
      .split(",")
      .map((item) => parseEmail(item))
      .filter(Boolean);
    const received = new Date(header(payloadHeaders, "Date") || Number(message.data.internalDate ?? Date.now())).toISOString();
    const risk = riskFor(subject, message.data.snippet ?? "");

    emails.push({
      id: `gmail-readonly-${message.data.id}`,
      mail_account_id: ACCOUNT_ID,
      business_unit_id: BUSINESS_UNIT_ID,
      client_id: CLIENT_ID,
      thread_id: `gmail-thread-${message.data.threadId ?? message.data.id}`,
      provider_message_id: `gmail-${message.data.id}`,
      direction: "inbound",
      from_email: from || "unknown@example.com",
      to_emails: to.length > 0 ? to : [ACCOUNT_EMAIL],
      subject,
      body_preview: message.data.snippet ?? "",
      matched_lead_id: null,
      risk_level: risk.risk_level,
      risk_flags: risk.risk_flags,
      human_approval_required: risk.human_approval_required,
      sync_status: risk.human_approval_required ? "needs_review" : "mock_imported",
      received_at: received
    });
  }

  const log = {
    id: `gmail-readonly-fetch-${Date.now()}`,
    account_id: ACCOUNT_ID,
    account_name: ACCOUNT_NAME,
    provider: "gmail",
    email_address: ACCOUNT_EMAIL,
    fetch_status: "success",
    fetched_count: emails.length,
    saved_count: emails.length,
    duplicate_count: 0,
    read_only: true,
    send_enabled: false,
    real_send_enabled: false,
    created_at: fetchedAt
  };

  const timeline = [
    {
      id: `gmail-readonly-activity-fetch-${Date.now()}`,
      entity_type: "system",
      entity_id: ACCOUNT_ID,
      entity_label: ACCOUNT_NAME,
      event_type: "mail_fetch_read_only_completed",
      actor_type: "adapter",
      actor_id: "gmail-readonly-script",
      summary: `Gmail read-only fetch completed: ${emails.length} messages.`,
      action: "mail_fetch_read_only_completed",
      result: "success",
      metadata_json: {
        account_id: ACCOUNT_ID,
        account_name: ACCOUNT_NAME,
        provider: "gmail",
        email_address: ACCOUNT_EMAIL,
        fetched_count: emails.length,
        saved_count: emails.length,
        duplicate_count: 0,
        read_only: true,
        send_enabled: false,
        real_send_enabled: false,
        scope: SCOPES[0]
      },
      created_at: fetchedAt
    },
    {
      id: `gmail-readonly-activity-save-${Date.now()}`,
      entity_type: "email_message",
      entity_id: ACCOUNT_ID,
      entity_label: ACCOUNT_NAME,
      event_type: "mail_messages_saved",
      actor_type: "adapter",
      actor_id: "gmail-readonly-script",
      summary: `${emails.length} Gmail read-only messages saved for Matched Emails.`,
      action: "mail_messages_saved",
      result: "success",
      requiresHumanApproval: emails.some((email) => email.human_approval_required),
      riskLevel: emails.some((email) => email.risk_level === "high") ? "high" : "low",
      metadata_json: {
        account_id: ACCOUNT_ID,
        fetched_count: emails.length,
        saved_count: emails.length,
        read_only: true,
        send_enabled: false,
        real_send_enabled: false
      },
      created_at: fetchedAt
    }
  ];

  const contents = `import type { ActivityTimelineItem, EmailMessage, MailFetchLog } from "../types/domain";

export const gmailReadOnlyEmailMessages: EmailMessage[] = ${escapeTs(emails)};

export const gmailReadOnlyMailFetchLogs: MailFetchLog[] = ${escapeTs([log])};

export const gmailReadOnlyActivityTimeline: ActivityTimelineItem[] = ${escapeTs(timeline)};
`;

  await fs.writeFile(OUTPUT_PATH, contents, "utf8");
  console.log(`Fetched ${emails.length} Gmail messages with read-only scope.`);
  console.log(`Updated ${OUTPUT_PATH}`);
  console.log("No email send, modify, delete, mark read/unread, auto-reply, HubSpot write, or OpenClaw customer contact was performed.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
