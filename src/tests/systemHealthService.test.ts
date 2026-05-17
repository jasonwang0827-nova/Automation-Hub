import { describe, expect, it } from "vitest";
import { featureFlags, type FeatureFlags } from "../config/featureFlags";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createSystemHealthService } from "../services/systemHealthService";

describe("system health service", () => {
  it("reports default environment mode as mock", () => {
    const service = createSystemHealthService();
    const status = service.getSystemHealthStatus();

    expect(status.environment_mode).toBe("mock");
  });

  it("keeps all real external operations disabled by default", () => {
    const service = createSystemHealthService();
    const status = service.getSystemHealthStatus();

    expect(status.real_operations_enabled).toBe(false);
    expect(status.database_persistence_enabled).toBe(false);
    expect(status.email_send_enabled).toBe(false);
    expect(status.hubspot_sync_enabled).toBe(false);
    expect(status.openclaw_execution_enabled).toBe(false);
  });

  it("returns disabled real operations and enabled mock boundaries", () => {
    const service = createSystemHealthService();

    expect(service.getDisabledRealOperations()).toContain("真实邮件发送");
    expect(service.getDisabledRealOperations()).toContain("真实 HubSpot 同步");
    expect(service.getEnabledMockBoundaries()).toContain("Mock adapters");
    expect(service.getEnabledMockBoundaries()).toContain("Dry-run adapters");
  });

  it("auditSystemHealth returns success when real operations are disabled", () => {
    const repository = createMockAutomationHubRepository();
    const service = createSystemHealthService({ repository });
    const result = service.auditSystemHealth();

    expect(result.status).toBe("success");
    expect(result.allowed).toBe(true);
    expect(result.entity?.real_operations_enabled).toBe(false);
    expect(result.timelineItem?.entity_type).toBe("system");
  });

  it("marks dangerous feature flag configuration as high risk", () => {
    const dangerousFlags: FeatureFlags = {
      ...featureFlags,
      enableRealEmailSend: true
    };
    const service = createSystemHealthService({ flags: dangerousFlags });
    const result = service.auditSystemHealth();

    expect(result.status).toBe("blocked");
    expect(result.allowed).toBe(false);
    expect(result.blockedBy).toBe("safety");
    expect(result.riskLevel).toBe("high");
    expect(result.requiresHumanApproval).toBe(true);
  });
});
