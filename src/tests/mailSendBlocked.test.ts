import { describe, expect, it } from "vitest";
import { createEmailAdapter } from "../adapters/factory";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createMailReadOnlyService } from "../services/mailReadOnlyService";
import { featureFlags } from "../config/featureFlags";

describe("mail send blocked", () => {
  it("email send feature flag remains disabled", () => {
    expect(featureFlags.enableRealEmailSend).toBe(false);
  });

  it("service blocks every send attempt and writes timeline", () => {
    const repository = createMockAutomationHubRepository();
    const service = createMailReadOnlyService(repository, createEmailAdapter("mock"));

    const result = service.attemptSendEmailBlocked("mail-profile-cyberskin-sales-gmail", { subject: "unsafe send" });

    expect(result.status).toBe("blocked");
    expect(result.allowed).toBe(false);
    expect(result.requiresHumanApproval).toBe(true);
    expect(repository.getActivityTimelineItems({ action: "mail_send_attempt_blocked" }).length).toBeGreaterThan(0);
  });
});
