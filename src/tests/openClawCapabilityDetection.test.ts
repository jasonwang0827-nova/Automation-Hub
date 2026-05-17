import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawCapabilityService, type SafeCommandRunner } from "../services/openClawCapabilityService";

const availableRunner: SafeCommandRunner = async (command, args) => {
  if (command === "which") return { stdout: "/usr/local/bin/openclaw\n", stderr: "" };
  if (command === "openclaw" && args[0] === "--version") return { stdout: "openclaw 1.2.3\n", stderr: "" };
  return { stdout: "", stderr: "" };
};

describe("OpenClaw capability detection", () => {
  it("detects command and version through safe detection only", async () => {
    const service = createOpenClawCapabilityService({ commandRunner: availableRunner });
    const result = await service.detectOpenClawCapabilities();

    expect(result.cli.command_available).toBe(true);
    expect(result.cli.version_detected).toBe(true);
    expect(result.cli.version_output).toContain("openclaw 1.2.3");
    expect(result.cli.real_execution_enabled).toBe(false);
    expect(result.cli.safe_detection_only).toBe(true);
  });

  it("returns unavailable instead of throwing when command is missing", async () => {
    const service = createOpenClawCapabilityService({
      commandRunner: async () => {
        throw new Error("command not found: openclaw");
      }
    });

    const result = await service.detectOpenClawCommand();

    expect(result.command_available).toBe(false);
    expect(result.error_message).toContain("command not found");
  });

  it("returns exists=false for missing workspace paths", async () => {
    const service = createOpenClawCapabilityService();
    const result = await service.detectWorkspacePath("/definitely/missing/openclaw-workspace");

    expect(result.exists).toBe(false);
    expect(result.readable).toBe(false);
  });

  it("auditOpenClawCapabilities returns MutationResult and writes Activity Timeline", async () => {
    const repository = createMockAutomationHubRepository();
    const service = createOpenClawCapabilityService({ repository, commandRunner: availableRunner });

    const result = await service.auditOpenClawCapabilities();
    const timeline = repository.getActivityTimelineItems({ entity_type: "system" });

    expect(result.status).toBe("success");
    expect(result.allowed).toBe(true);
    expect(result.entity?.safety.safe_detection_only).toBe(true);
    expect(timeline.some((item) => item.action === "openclaw_cli_capability_detection_completed")).toBe(true);
    expect(timeline.some((item) => item.action === "openclaw_workspace_detection_completed")).toBe(true);
  });
});
