import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawCapabilityService, type SafeCommandRunner } from "../services/openClawCapabilityService";

const safeRunner: SafeCommandRunner = async (command, args) => {
  if (command === "which") return { stdout: "/usr/local/bin/openclaw\n", stderr: "" };
  if (command === "openclaw" && args[0] === "--version") return { stdout: "openclaw 1.2.3\n", stderr: "" };
  return { stdout: "", stderr: "" };
};

describe("OpenClaw profile detection", () => {
  it("detectOpenClawProfile does not execute real tasks", async () => {
    const repository = createMockAutomationHubRepository();
    const service = createOpenClawCapabilityService({ repository, commandRunner: safeRunner });

    const result = await service.detectOpenClawProfile("profile-nova-local");

    expect(result.safety.safe_detection_only).toBe(true);
    expect(result.safety.real_execution_enabled).toBe(false);
    expect(result.safety.forbidden_commands_blocked).toBe(true);
  });

  it("profile detection audit writes Activity Timeline and audit record", async () => {
    const repository = createMockAutomationHubRepository();
    const service = createOpenClawCapabilityService({ repository, commandRunner: safeRunner });

    const result = await service.auditOpenClawProfile("profile-nova-local");
    const records = repository.getOpenClawDetectionAuditRecords();
    const timeline = repository.getActivityTimelineItems({ entity_type: "system" });

    expect(result.status).toBe("success");
    expect(records.some((record) => record.profile_id === "profile-nova-local")).toBe(true);
    expect(timeline.some((item) => item.action === "openclaw_profile_detection_started")).toBe(true);
    expect(timeline.some((item) => item.action === "openclaw_profile_detection_completed")).toBe(true);
  });

  it("getLastProfileDetection returns the latest profile detection result", async () => {
    const repository = createMockAutomationHubRepository();
    const service = createOpenClawCapabilityService({ repository, commandRunner: safeRunner });

    await service.auditOpenClawProfile("profile-nova-local");

    expect(service.getLastProfileDetection("profile-nova-local")?.safety.safe_detection_only).toBe(true);
  });
});
