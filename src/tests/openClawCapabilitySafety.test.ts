import { describe, expect, it } from "vitest";
import {
  forbiddenOpenClawCommands,
  isAllowedOpenClawDetectionCommand,
  isForbiddenOpenClawDetectionCommand
} from "../services/openClawCapabilityService";

describe("OpenClaw capability safety", () => {
  it("allows only command existence and version checks", () => {
    expect(isAllowedOpenClawDetectionCommand("which", ["openclaw"])).toBe(true);
    expect(isAllowedOpenClawDetectionCommand("openclaw", ["--version"])).toBe(true);
    expect(isAllowedOpenClawDetectionCommand("openclaw", ["version"])).toBe(true);
  });

  it("blocks run, task, login, send, hubspot, and social command forms", () => {
    expect(isForbiddenOpenClawDetectionCommand("openclaw", ["run"])).toBe(true);
    expect(isForbiddenOpenClawDetectionCommand("openclaw", ["task", "run"])).toBe(true);
    expect(isForbiddenOpenClawDetectionCommand("openclaw", ["channels", "login"])).toBe(true);
    expect(isForbiddenOpenClawDetectionCommand("openclaw", ["agents", "run"])).toBe(true);
    expect(isForbiddenOpenClawDetectionCommand("openclaw", ["send"])).toBe(true);
    expect(isForbiddenOpenClawDetectionCommand("openclaw", ["hubspot"])).toBe(true);
    expect(isForbiddenOpenClawDetectionCommand("openclaw", ["social"])).toBe(true);
    expect(forbiddenOpenClawCommands).toContain("openclaw task run");
  });

  it("does not treat unsafe commands as allowed detection commands", () => {
    expect(isAllowedOpenClawDetectionCommand("openclaw", ["run"])).toBe(false);
    expect(isAllowedOpenClawDetectionCommand("openclaw", ["agents", "run"])).toBe(false);
    expect(isAllowedOpenClawDetectionCommand("openclaw", ["channels", "login"])).toBe(false);
  });
});
