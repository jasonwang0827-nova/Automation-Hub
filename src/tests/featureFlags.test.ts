import { describe, expect, it } from "vitest";
import { featureFlags } from "../config/featureFlags";

describe("feature flags", () => {
  it("keeps all real integration feature flags disabled by default", () => {
    expect(featureFlags.enableRealEmailRead).toBe(false);
    expect(featureFlags.enableRealEmailSend).toBe(false);
    expect(featureFlags.enableRealHubSpotSync).toBe(false);
    expect(featureFlags.enableRealOpenClawExecution).toBe(false);
    expect(featureFlags.enableRealSocialIntake).toBe(false);
    expect(featureFlags.enableDatabasePersistence).toBe(false);
  });

  it("allows only mock and dry-run adapter placeholders", () => {
    expect(featureFlags.enableMockAdapters).toBe(true);
    expect(featureFlags.enableDryRunAdapters).toBe(true);
  });
});
