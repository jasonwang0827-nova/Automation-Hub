import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createTaskRouterService } from "../services/taskRouterService";

describe("mock task execution", () => {
  it("blocks automatic execution for high-risk tasks", () => {
    const repository = createMockAutomationHubRepository();
    const service = createTaskRouterService(repository);
    const result = service.executeTaskMock("task-draft-review-001");

    expect(result.status).toBe("blocked");
    expect(result.blockedBy).toBe("safety");
    expect(result.reason).toBe("高风险任务需要人工审批，不能自动执行");
    expect(result.requiresHumanApproval).toBe(true);
  });

  it("supports pending -> assigned -> running -> completed", () => {
    const repository = createMockAutomationHubRepository();
    const service = createTaskRouterService(repository);

    const routed = service.routeTask("task-email-analysis-001");
    expect(routed.entity?.task_status).toBe("assigned");

    const running = service.executeTaskMock("task-email-analysis-001");
    expect(running.entity?.task_status).toBe("running");

    const completed = service.completeTaskWithMockResult("task-email-analysis-001");
    expect(completed.entity?.task_status).toBe("completed");
    expect(completed.entity?.result_json).toMatchObject({
      mock: true,
      agent_name: "nova",
      task_type: "email_analysis"
    });
  });

  it("failed task records errorMessage", () => {
    const repository = createMockAutomationHubRepository();
    const service = createTaskRouterService(repository);
    const failed = service.failAutomationTask("task-nina-001", "Mock execution failed");

    expect(failed.status).toBe("success");
    expect(failed.entity?.task_status).toBe("failed");
    expect(failed.entity?.error_message).toBe("Mock execution failed");
  });

  it("mock execution writes result_json and Activity Timeline", () => {
    const repository = createMockAutomationHubRepository();
    const service = createTaskRouterService(repository);
    service.routeTask("task-email-analysis-001");
    service.executeTaskMock("task-email-analysis-001");
    const completed = service.completeTaskWithMockResult("task-email-analysis-001");

    expect(completed.entity?.result_json).toBeTruthy();
    expect(
      repository
        .getActivityTimeline()
        .some((item) => item.entity_id === "task-email-analysis-001" && item.event_type === "task_completed")
    ).toBe(true);
  });
});
