import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type { AutomationHubIntegrationRepository } from "../repositories/types";

describe("integration repository capability", () => {
  it("reports Gmail, HubSpot, OpenClaw, social, and database as mock, disabled, or dry-run", () => {
    const repository: AutomationHubIntegrationRepository = createMockAutomationHubRepository();
    const health = repository.getIntegrationHealth();
    const providers = health.map((item) => item.provider);

    expect(providers).toContain("gmail");
    expect(providers).toContain("hubspot");
    expect(providers).toContain("openclaw");
    expect(providers).toContain("social");
    expect(providers).toContain("database");
    expect(health.every((item) => ["mock", "disabled", "dry_run"].includes(item.mode))).toBe(true);
    expect(health.every((item) => item.can_write === false)).toBe(true);
  });

  it("reports the current mock boundary as fully blocking real external writes", () => {
    const repository = createMockAutomationHubRepository();
    const boundary = repository.getMockBoundaryStatus();

    expect(boundary.external_apis_disabled).toBe(true);
    expect(boundary.database_writes_disabled).toBe(true);
    expect(boundary.automatic_email_sending_disabled).toBe(true);
    expect(boundary.hubspot_writes_blocked).toBe(true);
    expect(boundary.openclaw_real_execution_blocked).toBe(true);
    expect(boundary.social_apis_disabled).toBe(true);
  });

  it("reports adapter modes with no real writes enabled", () => {
    const repository = createMockAutomationHubRepository();
    const adapterModes = repository.getAdapterModes();

    expect(adapterModes.length).toBeGreaterThan(0);
    expect(adapterModes.every((adapter) => adapter.is_mock)).toBe(true);
    expect(adapterModes.every((adapter) => adapter.supports_dry_run)).toBe(true);
    expect(adapterModes.every((adapter) => adapter.real_writes_enabled === false)).toBe(true);
  });
});
