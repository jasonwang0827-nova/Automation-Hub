import { describe, expect, it } from "vitest";
import { mockOpenClawAdapter } from "../adapters/mockOpenClawAdapter";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawContractService } from "../services/openClawContractService";
import { createTaskRouterService } from "../services/taskRouterService";

describe("mock OpenClaw contract adapter", () => {
  it("returns OpenClawTaskResult contract", () => {
    const repository = createMockAutomationHubRepository();
    repository.assignTaskToAgent("task-email-analysis-001", "agent-nova");
    const payload = createOpenClawContractService(repository).buildOpenClawTaskPayload("task-email-analysis-001");
    const result = mockOpenClawAdapter.executeTaskMock(payload);

    expect(result.status).toBe("success");
    expect(result.data?.task_id).toBe(payload.task_id);
    expect(result.data?.agent_name).toBe("nova");
    expect(result.data?.status).toBe("success");
  });

  it("returns dry-run result status", () => {
    const repository = createMockAutomationHubRepository();
    repository.assignTaskToAgent("task-email-analysis-001", "agent-nova");
    const payload = createOpenClawContractService(repository).buildOpenClawTaskPayload("task-email-analysis-001");
    const result = mockOpenClawAdapter.executeTaskDryRun(payload);

    expect(result.status).toBe("dry_run");
    expect(result.data?.status).toBe("dry_run");
  });

  it("keeps blocked boundaries for direct HubSpot update and external command", () => {
    expect(mockOpenClawAdapter.directHubSpotUpdate().blocked).toBe(true);
    expect(mockOpenClawAdapter.directHubSpotUpdate().reason).toContain("OpenClaw cannot update HubSpot");
    expect(mockOpenClawAdapter.executeExternalCommand().blocked).toBe(true);
  });

  it("automation task result_json can save OpenClawTaskResult", () => {
    const repository = createMockAutomationHubRepository();
    const service = createTaskRouterService(repository, mockOpenClawAdapter);

    service.routeTask("task-email-analysis-001");
    service.completeTaskWithMockResult("task-email-analysis-001");

    const task = repository.getAutomationTasks().find((item) => item.id === "task-email-analysis-001");
    expect(task?.result_json?.task_id).toBe("task-email-analysis-001");
    expect(task?.result_json?.status).toBe("success");
    expect(task?.result_json?.agent_name).toBe("nova");
  });
});
