import { describe, expect, it } from "vitest";
import { createEmailAdapter, createHubSpotAdapter, createOpenClawAdapter } from "../adapters/factory";

describe("adapter factory", () => {
  it("returns mock adapters in mock mode", () => {
    const email = createEmailAdapter("mock");
    const hubSpot = createHubSpotAdapter("mock");
    const openClaw = createOpenClawAdapter("mock");

    expect(email.isMock).toBe(true);
    expect(hubSpot.isMock).toBe(true);
    expect(openClaw.isMock).toBe(true);
    expect(email.mode).toBe("mock");
  });

  it("uses dry-run placeholders without executing real APIs", () => {
    const email = createEmailAdapter("dry_run");
    const hubSpot = createHubSpotAdapter("dry_run");
    const openClaw = createOpenClawAdapter("dry_run");

    expect(email.mode).toBe("dry_run");
    expect(hubSpot.writeRecord().status).toBe("blocked");
    expect(openClaw.executeExternalCommand().status).toBe("blocked");
    expect(email.sendEmail().status).toBe("blocked");
  });

  it("keeps real-disabled mode blocked", () => {
    const email = createEmailAdapter("real_disabled");
    const hubSpot = createHubSpotAdapter("real_disabled");
    const openClaw = createOpenClawAdapter("real_disabled");

    expect(email.mode).toBe("real_disabled");
    expect(email.sendEmail().blocked).toBe(true);
    expect(hubSpot.writeRecord().blocked).toBe(true);
    expect(openClaw.directHubSpotUpdate().blocked).toBe(true);
  });
});
