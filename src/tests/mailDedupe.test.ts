import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type { MailMessageFetchResult } from "../types/domain";

const baseMessage: MailMessageFetchResult = {
  message_id: "mock-gmail-msg-001",
  thread_id: "thread-gmail-001",
  from_email: "duplicate@example.com",
  to_emails: ["jason.wang@cyberskin.com"],
  subject: "Duplicate",
  body_preview: "Duplicate message",
  received_at: "2026-05-17T11:00:00-04:00",
  matched_keywords: [],
  risk_level: "low",
  human_approval_required: false
};

describe("mail message dedupe", () => {
  it("dedupes by provider message_id", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.dedupeEmailMessages([{ ...baseMessage, thread_id: "new-thread" }]);

    expect(result.entity?.duplicate_count).toBe(1);
    expect(result.entity?.duplicate_messages[0].dedupe_status).toBe("duplicate");
  });

  it("dedupes by thread_id", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.dedupeEmailMessages([{ ...baseMessage, message_id: "new-message-id" }]);

    expect(result.entity?.duplicate_count).toBe(1);
  });

  it("allows new message/thread combinations", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.dedupeEmailMessages([{ ...baseMessage, message_id: "unique-message", thread_id: "unique-thread" }]);

    expect(result.entity?.saved_count).toBe(1);
    expect(result.entity?.unique_messages[0].dedupe_status).toBe("new");
  });
});
