import { describe, expect, it } from "vitest";
import { createEmailAdapter } from "../adapters/factory";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createMailReadOnlyService } from "../services/mailReadOnlyService";

describe("mail read-only service", () => {
  it("passes preflight for an active read-only account", () => {
    const repository = createMockAutomationHubRepository();
    const service = createMailReadOnlyService(repository, createEmailAdapter("mock"));

    const result = service.validateMailReadOnlyPreflight("mail-profile-cyberskin-sales-gmail");

    expect(result.status).toBe("success");
    expect(result.entity?.read_only_enabled).toBe(true);
    expect(result.entity?.send_enabled).toBe(false);
  });

  it("blocks fetch for an inactive account", () => {
    const repository = createMockAutomationHubRepository();
    const account = repository.getMailAccountProfile("mail-profile-cyberskin-sales-gmail");
    if (account) account.status = "inactive";
    const service = createMailReadOnlyService(repository, createEmailAdapter("mock"));

    const result = service.fetchMailAccountReadOnly("mail-profile-cyberskin-sales-gmail");

    expect(result.status).toBe("blocked");
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("active");
  });

  it("fetch writes fetch log and Activity Timeline", () => {
    const repository = createMockAutomationHubRepository();
    const service = createMailReadOnlyService(repository, createEmailAdapter("mock"));

    const result = service.fetchMailAccountReadOnly("mail-profile-cyberskin-sales-gmail");

    expect(result.status).toBe("success");
    expect(repository.getMailFetchLogs().length).toBeGreaterThan(0);
    expect(repository.getActivityTimelineItems({ action: "mail_fetch_read_only_completed" }).length).toBeGreaterThan(0);
  });
});
