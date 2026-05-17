import { describe, expect, it } from "vitest";
import { renderDashboardPage } from "../pages/dashboardPage";
import { createOpenClawCapabilityService, type SafeCommandRunner } from "../services/openClawCapabilityService";
import { createAutomationHubStore } from "../store/automationHubStore";

const availableRunner: SafeCommandRunner = async (command, args) => {
  if (command === "which") return { stdout: "/usr/local/bin/openclaw\n", stderr: "" };
  if (command === "openclaw" && args[0] === "--version") return { stdout: "openclaw 1.2.3\n", stderr: "" };
  return { stdout: "", stderr: "" };
};

describe("Dashboard OpenClaw capability summary", () => {
  it("shows not checked before capability detection", () => {
    const store = createAutomationHubStore();
    const html = renderDashboardPage(store);

    expect(html).toContain("OpenClaw CLI 能力");
    expect(html).toContain("not checked");
    expect(html).toContain("Nova workspace");
    expect(html).toContain("Nina workspace");
  });

  it("service can produce a capability summary for dashboard state", async () => {
    const service = createOpenClawCapabilityService({ commandRunner: availableRunner });
    const result = await service.detectOpenClawCapabilities();

    expect(result.cli.command_available).toBe(true);
    expect(result.safety.real_execution_enabled).toBe(false);
    expect(result.safety.safe_detection_only).toBe(true);
  });
});
