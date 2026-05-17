import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";

describe("OpenClaw environment profiles", () => {
  it("reads OpenClaw environment profiles", () => {
    const repository = createMockAutomationHubRepository();
    const profiles = repository.getOpenClawEnvironmentProfiles();

    expect(profiles.length).toBeGreaterThanOrEqual(3);
    expect(repository.getActiveOpenClawEnvironmentProfiles().length).toBeGreaterThanOrEqual(3);
  });

  it("includes Nova Local and Nina Local profiles", () => {
    const repository = createMockAutomationHubRepository();
    const profiles = repository.getOpenClawEnvironmentProfiles();

    expect(profiles.some((profile) => profile.profile_name === "Nova Local")).toBe(true);
    expect(profiles.some((profile) => profile.profile_name === "Nina Local")).toBe(true);
  });

  it("keeps real_execution_enabled false and safe_detection_only true", () => {
    const repository = createMockAutomationHubRepository();

    for (const profile of repository.getOpenClawEnvironmentProfiles()) {
      expect(profile.real_execution_enabled).toBe(false);
      expect(profile.safe_detection_only).toBe(true);
    }
  });

  it("can update profile status without enabling real execution", () => {
    const repository = createMockAutomationHubRepository();
    const result = repository.updateOpenClawEnvironmentProfileStatus("profile-nova-local", "inactive");

    expect(result.status).toBe("success");
    expect(result.entity?.status).toBe("inactive");
    expect(result.entity?.real_execution_enabled).toBe(false);
    expect(result.timelineItem?.action).toBe("openclaw_profile_status_updated");
  });
});
