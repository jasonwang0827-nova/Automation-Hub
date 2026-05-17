import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";

describe("mail account profiles", () => {
  it("can read mock mail account profiles", () => {
    const repository = createMockAutomationHubRepository();
    const profiles = repository.getMailAccountProfiles();

    expect(profiles.map((profile) => profile.account_name)).toContain("Cyberskin Sales Gmail");
    expect(profiles.map((profile) => profile.account_name)).toContain("Client Demo Outlook");
    expect(profiles.map((profile) => profile.account_name)).toContain("Mock Support Inbox");
  });

  it("identifies active read-only accounts", () => {
    const repository = createMockAutomationHubRepository();
    const active = repository.getActiveReadOnlyMailAccounts();

    expect(active.length).toBeGreaterThanOrEqual(3);
    expect(active.every((account) => account.status === "active" && account.read_only_enabled)).toBe(true);
  });

  it("keeps send flags disabled by default", () => {
    const repository = createMockAutomationHubRepository();

    expect(repository.getMailAccountProfiles().every((account) => account.send_enabled === false)).toBe(true);
    expect(repository.getMailAccountProfiles().every((account) => account.real_send_enabled === false)).toBe(true);
  });
});
