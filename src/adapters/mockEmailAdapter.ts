import { mockData } from "../data/mockData";
import type { BlockedMockResult, EmailAdapter, EmailFetchOptions, EmailFetchResult, EmailSendAttemptResult } from "./types";
import type { EmailMessage, MailAccount, MailMessageFetchResult, MailReadOnlyStatus } from "../types/domain";

export const MOCK_EMAIL_ADAPTER_NOTICE =
  "MOCK ONLY: mockEmailAdapter never connects to Gmail, Outlook, IMAP, or any real mailbox API.";

const lastFetchStatus = new Map<string, MailReadOnlyStatus>();

export function getMockMailAccounts(): MailAccount[] {
  return mockData.mail_accounts;
}

export function getMockEmailMessages(): EmailMessage[] {
  return mockData.email_messages;
}

function getProfile(accountId: string) {
  return mockData.mail_account_profiles.find((account) => account.id === accountId);
}

function buildMockMessages(accountId: string): MailMessageFetchResult[] {
  const profile = getProfile(accountId);
  const now = "2026-05-17T11:00:00-04:00";
  if (!profile) return [];

  if (profile.provider === "gmail") {
    return [
      {
        message_id: "mock-readonly-gmail-msg-001",
        thread_id: "mock-readonly-gmail-thread-001",
        from_email: "buyer@medical-bulk.example",
        to_emails: [profile.email_address],
        subject: "Bulk quote request with payment and inventory questions",
        body_preview: "Can you confirm price tiers, discount, inventory, payment timing, and replacement coverage?",
        received_at: now,
        matched_keywords: ["pricing", "discount", "inventory", "payment", "replacement"],
        risk_level: "high",
        human_approval_required: true,
        dedupe_status: "new"
      },
      {
        message_id: "mock-readonly-gmail-msg-002",
        thread_id: "mock-readonly-gmail-thread-002",
        from_email: "ops@clinic.example",
        to_emails: [profile.email_address],
        subject: "Interested in wholesale catalog",
        body_preview: "Please send the wholesale catalog and next steps for opening a buyer account.",
        received_at: "2026-05-17T11:03:00-04:00",
        matched_keywords: ["inquiry", "catalog"],
        risk_level: "low",
        human_approval_required: false,
        dedupe_status: "new"
      }
    ];
  }

  if (profile.provider === "outlook") {
    return [
      {
        message_id: "mock-readonly-outlook-msg-001",
        thread_id: "mock-readonly-outlook-thread-001",
        from_email: "buyer@client-demo-lead.example",
        to_emails: [profile.email_address],
        subject: "Request showroom meeting",
        body_preview: "We want to schedule a showroom meeting and discuss available product categories.",
        received_at: "2026-05-17T11:05:00-04:00",
        matched_keywords: ["meeting", "showroom"],
        risk_level: "low",
        human_approval_required: false,
        dedupe_status: "new"
      }
    ];
  }

  return [
    {
      message_id: "mock-readonly-support-msg-001",
      thread_id: "mock-readonly-support-thread-001",
      from_email: "support-request@example.net",
      to_emails: [profile.email_address],
      subject: "Replacement request needs review",
      body_preview: "The customer is asking about a replacement and complaint escalation.",
      received_at: "2026-05-17T11:10:00-04:00",
      matched_keywords: ["replacement", "complaint"],
      risk_level: "high",
      human_approval_required: true,
      dedupe_status: "new"
    }
  ];
}

export function mockSendEmail(): BlockedMockResult {
  return {
    status: "blocked",
    ok: false,
    blocked: true,
    mock: true,
    reason: "Blocked by safety rules: automatic email sending is disabled in the mock adapter."
  };
}

export function validateReadOnlyCapability(accountId: string) {
  const profile = getProfile(accountId);
  if (!profile) {
    return {
      status: "blocked" as const,
      ok: false,
      blocked: true,
      mock: true,
      reason: "Mailbox profile not found for read-only validation."
    };
  }
  if (profile.status !== "active" || !profile.read_only_enabled || profile.send_enabled || profile.real_send_enabled) {
    return {
      status: "blocked" as const,
      ok: false,
      blocked: true,
      mock: true,
      reason: "Mailbox profile is not eligible for read-only fetch."
    };
  }
  return {
    status: "success" as const,
    ok: true,
    blocked: false,
    mock: true,
    data: {
      account_id: accountId,
      read_only: true as const,
      send_enabled: false as const,
      real_send_enabled: false as const
    }
  };
}

export function fetchMessagesReadOnly(accountId: string, options: EmailFetchOptions = {}): EmailFetchResult {
  const validation = validateReadOnlyCapability(accountId);
  if (!validation.ok) {
    lastFetchStatus.set(accountId, "blocked");
    return {
      account_id: accountId,
      status: "blocked",
      messages: [],
      fetched_count: 0,
      read_only: true,
      send_enabled: false,
      real_send_enabled: false,
      reason: validation.reason
    };
  }
  const messages = buildMockMessages(accountId).slice(0, options.limit ?? 25);
  lastFetchStatus.set(accountId, "fetched");
  return {
    account_id: accountId,
    status: "success",
    messages,
    fetched_count: messages.length,
    read_only: true,
    send_enabled: false,
    real_send_enabled: false
  };
}

export function attemptSendEmailBlocked(payload: Record<string, unknown> = {}): EmailSendAttemptResult {
  return {
    ...mockSendEmail(),
    account_id: typeof payload.account_id === "string" ? payload.account_id : undefined,
    read_only: true,
    send_enabled: false,
    real_send_enabled: false
  };
}

export const mockEmailAdapter: EmailAdapter = {
  adapterName: "mockEmailAdapter",
  isMock: true,
  supportsDryRun: true,
  mode: "mock",
  getMailAccounts: getMockMailAccounts,
  getEmailMessages: getMockEmailMessages,
  getAdapterMode: () => "mock",
  validateReadOnlyCapability,
  fetchMessagesReadOnly,
  getLastFetchStatus: (accountId) => lastFetchStatus.get(accountId) ?? null,
  attemptSendEmailBlocked,
  sendEmail: mockSendEmail
};
