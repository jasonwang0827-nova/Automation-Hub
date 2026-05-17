import { describe, expect, it } from "vitest";
import { createEmailAdapter } from "../adapters/factory";

describe("mail read-only adapter", () => {
  it("validates read-only capability for an active mock Gmail profile", () => {
    const adapter = createEmailAdapter("mock");
    const result = adapter.validateReadOnlyCapability("mail-profile-cyberskin-sales-gmail");

    expect(result.status).toBe("success");
    expect(result.data?.read_only).toBe(true);
    expect(result.data?.send_enabled).toBe(false);
    expect(result.data?.real_send_enabled).toBe(false);
  });

  it("fetchMessagesReadOnly returns mock messages without real Gmail or Outlook calls", () => {
    const adapter = createEmailAdapter("mock");
    const result = adapter.fetchMessagesReadOnly("mail-profile-cyberskin-sales-gmail");

    expect(result.status).toBe("success");
    expect(result.read_only).toBe(true);
    expect(result.send_enabled).toBe(false);
    expect(result.real_send_enabled).toBe(false);
    expect(result.messages.length).toBeGreaterThan(0);
    expect(result.messages[0].message_id).toBeTruthy();
  });

  it("send attempt is always blocked", () => {
    const adapter = createEmailAdapter("mock");
    const result = adapter.attemptSendEmailBlocked({ account_id: "mail-profile-cyberskin-sales-gmail" });

    expect(result.status).toBe("blocked");
    expect(result.blocked).toBe(true);
    expect(result.send_enabled).toBe(false);
    expect(result.real_send_enabled).toBe(false);
  });
});
