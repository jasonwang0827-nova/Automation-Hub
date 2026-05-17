import { describe, expect, it } from "vitest";
import { createAutomationHubRepository } from "../repositories/factory";

describe("repository factory", () => {
  it("returns a usable repository in mock mode", () => {
    const repository = createAutomationHubRepository("mock");

    expect(repository.getLeads().length).toBeGreaterThan(0);
    expect(repository.getMockBoundaryStatus().external_apis_disabled).toBe(true);
  });

  it("returns a dry-run placeholder without real database writes", () => {
    const repository = createAutomationHubRepository("dry_run");
    const database = repository.getIntegrationHealth().find((item) => item.provider === "database");

    expect(database?.mode).toBe("dry_run");
    expect(database?.can_write).toBe(false);
    expect(repository.getMockBoundaryStatus().database_writes_disabled).toBe(true);
  });

  it("returns a real-disabled repository that blocks real external operation boundaries", () => {
    const repository = createAutomationHubRepository("real_disabled");
    const health = repository.getIntegrationHealth();

    expect(health.every((item) => item.can_write === false)).toBe(true);
    expect(repository.getMockBoundaryStatus().hubspot_writes_blocked).toBe(true);
    expect(repository.getMockBoundaryStatus().openclaw_real_execution_blocked).toBe(true);
  });
});
