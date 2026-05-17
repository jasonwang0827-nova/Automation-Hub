import { describe, expect, it } from "vitest";
import { mockEmailAdapter } from "../adapters/mockEmailAdapter";
import { mockHubSpotAdapter } from "../adapters/mockHubSpotAdapter";
import { mockOpenClawAdapter } from "../adapters/mockOpenClawAdapter";

describe("mock adapter blocking behavior", () => {
  it("marks adapters as mock", () => {
    expect(mockEmailAdapter.isMock).toBe(true);
    expect(mockHubSpotAdapter.isMock).toBe(true);
    expect(mockOpenClawAdapter.isMock).toBe(true);
  });

  it("blocks real email sending with a mock result", () => {
    expect(mockEmailAdapter.sendEmail()).toMatchObject({
      ok: false,
      blocked: true,
      mock: true
    });
  });

  it("blocks real HubSpot writes with a mock result", () => {
    expect(mockHubSpotAdapter.writeRecord()).toMatchObject({
      ok: false,
      blocked: true,
      mock: true
    });
  });

  it("blocks real OpenClaw external execution with a mock result", () => {
    expect(mockOpenClawAdapter.executeExternalCommand()).toMatchObject({
      ok: false,
      blocked: true,
      mock: true
    });
  });

  it("blocks OpenClaw direct HubSpot updates", () => {
    expect(mockOpenClawAdapter.directHubSpotUpdate()).toMatchObject({
      ok: false,
      blocked: true,
      mock: true
    });
  });
});
