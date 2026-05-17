import { describe, expect, it } from "vitest";
import { mockData } from "../data/mockData";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createTaskRouterService } from "../services/taskRouterService";

describe("routing policy management", () => {
  it("reads all routing policies", () => {
    const repository = createMockAutomationHubRepository();
    expect(repository.getAgentRoutingPolicies().length).toBeGreaterThan(0);
    expect(repository.getAgentRoutingPolicies().some((policy) => policy.policy_name === "Email analysis to nova")).toBe(true);
  });

  it("inactive policy is not used by router", () => {
    const repository = createMockAutomationHubRepository();
    const service = createTaskRouterService(repository);
    const inactivePolicy = repository.getAgentRoutingPolicies().find((policy) => policy.status === "inactive")!;

    expect(inactivePolicy.preferred_agent_name).toBe("email-agent");
    const routed = service.routeTask("task-email-analysis-001");
    const assignedAgent = repository.getAutomationAgents().find((agent) => agent.id === routed.entity?.assigned_agent_id);
    expect(assignedAgent?.agent_name).not.toBe(inactivePolicy.preferred_agent_name);
  });

  it("deactivate policy prevents router matching it", () => {
    const repository = createMockAutomationHubRepository();
    const service = createTaskRouterService(repository);
    const policy = repository.getAgentRoutingPolicies().find((item) => item.id === "policy-email-analysis-nova")!;

    const deactivated = service.deactivatePolicy(policy.id);
    const routed = service.routeTask("task-email-analysis-001");

    expect(deactivated.status).toBe("success");
    expect(routed.status).toBe("blocked");
    expect(routed.reason).toBe("没有可用的 routing policy 处理该任务");
  });

  it("activate policy allows router to match it again", () => {
    const seed = structuredClone(mockData);
    seed.agent_routing_policies = seed.agent_routing_policies.map((policy) =>
      policy.id === "policy-email-analysis-nova" ? { ...policy, status: "inactive" } : policy
    );
    const repository = createMockAutomationHubRepository(seed);
    const service = createTaskRouterService(repository);

    const activated = service.activatePolicy("policy-email-analysis-nova");
    const routed = service.routeTask("task-email-analysis-001");

    expect(activated.status).toBe("success");
    expect(routed.status).toBe("success");
  });

  it("updates requires_human_approval with a success MutationResult", () => {
    const repository = createMockAutomationHubRepository();
    const service = createTaskRouterService(repository);
    const result = service.updatePolicyApprovalFlag("policy-email-analysis-nova", true);

    expect(result.status).toBe("success");
    expect(result.entity?.requires_human_approval).toBe(true);
  });

  it("blocks enabling high-risk auto execute", () => {
    const repository = createMockAutomationHubRepository();
    const service = createTaskRouterService(repository);
    const result = service.attemptEnableHighRiskAutoExecute("policy-email-analysis-nova");

    expect(result.status).toBe("blocked");
    expect(result.allowed).toBe(false);
    expect(result.blockedBy).toBe("safety");
    expect(result.reason).toContain("高风险自动执行");
    expect(result.entity?.allow_high_risk_auto_execute).toBe(false);
  });

  it("updates risk_level_limit successfully", () => {
    const repository = createMockAutomationHubRepository();
    const service = createTaskRouterService(repository);
    const result = service.updatePolicyRiskLimit("policy-email-analysis-nova", "high");

    expect(result.status).toBe("success");
    expect(result.entity?.risk_level_limit).toBe("high");
  });

  it("returns blocked reason when no active policy exists", () => {
    const seed = structuredClone(mockData);
    seed.agent_routing_policies = seed.agent_routing_policies.map((policy) =>
      policy.task_type === "email_analysis" ? { ...policy, status: "inactive" } : policy
    );
    const repository = createMockAutomationHubRepository(seed);
    const service = createTaskRouterService(repository);
    const result = service.routeTask("task-email-analysis-001");

    expect(result.status).toBe("blocked");
    expect(result.reason).toBe("没有可用的 routing policy 处理该任务");
  });

  it("policy mutation writes Activity Timeline", () => {
    const repository = createMockAutomationHubRepository();
    const initialCount = repository.getActivityTimeline().length;
    const result = repository.deactivateAgentRoutingPolicy("policy-email-analysis-nova");

    expect(result.timelineItem?.entity_type).toBe("agent_routing_policy");
    expect(repository.getActivityTimeline().length).toBe(initialCount + 1);
  });
});
