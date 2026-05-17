import { describe, expect, it } from "vitest";
import { mockOpenClawAdapter } from "../adapters/mockOpenClawAdapter";
import { mockData } from "../data/mockData";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawContractService } from "../services/openClawContractService";

describe("OpenClaw adapter boundary", () => {
  it("does not execute real OpenClaw commands", () => {
    const result = mockOpenClawAdapter.executeExternalCommand();

    expect(result.status).toBe("blocked");
    expect(result.blocked).toBe(true);
    expect(result.reason).toContain("never executes real external commands");
  });

  it("does not allow direct HubSpot updates", () => {
    const result = mockOpenClawAdapter.directHubSpotUpdate();

    expect(result.status).toBe("blocked");
    expect(result.blocked).toBe(true);
    expect(result.reason).toContain("OpenClaw cannot update HubSpot");
  });

  it("returns structured mock task execution results without external side effects", () => {
    const repository = createMockAutomationHubRepository(mockData);
    repository.assignTaskToAgent("task-email-analysis-001", "agent-nova");
    const payload = createOpenClawContractService(repository).buildOpenClawTaskPayload("task-email-analysis-001");
    const result = mockOpenClawAdapter.executeTaskMock(payload);

    expect(result.status).toBe("success");
    expect(result.mock).toBe(true);
    expect(result.data).toMatchObject({
      status: "success",
      agent_name: "nova",
      task_type: "email_analysis"
    });
  });
});
