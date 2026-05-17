import { describe, expect, it } from "vitest";
import { mockData } from "../data/mockData";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createTaskRouterService } from "../services/taskRouterService";
import type { AutomationHubData } from "../types/domain";

function repositoryWith(seedMutator?: (data: AutomationHubData) => void) {
  const seed = structuredClone(mockData);
  seedMutator?.(seed);
  const repository = createMockAutomationHubRepository(seed);
  return {
    repository,
    service: createTaskRouterService(repository)
  };
}

describe("agent routing", () => {
  it("routes email_analysis task to nova", () => {
    const { repository, service } = repositoryWith();
    const result = service.routeTask("task-email-analysis-001");

    expect(result.status).toBe("success");
    const assignedAgent = repository.getAutomationAgents().find((agent) => agent.id === result.entity?.assigned_agent_id);
    expect(assignedAgent?.agent_name).toBe("nova");
    expect(result.entity?.task_status).toBe("assigned");
  });

  it("routes lead_enrichment task to nina", () => {
    const { repository, service } = repositoryWith();
    const result = service.routeTask("task-lead-enrichment-001");

    expect(result.status).toBe("success");
    const assignedAgent = repository.getAutomationAgents().find((agent) => agent.id === result.entity?.assigned_agent_id);
    expect(assignedAgent?.agent_name).toBe("nina");
    expect(result.entity?.task_status).toBe("assigned");
  });

  it("blocks routing when task_type does not match agent capabilities", () => {
    const { service } = repositoryWith((seed) => {
      const nova = seed.automation_agents.find((agent) => agent.agent_name === "nova");
      if (nova) nova.capabilities = nova.capabilities.filter((capability) => capability !== "email_analysis");
    });

    const result = service.routeTask("task-email-analysis-001");

    expect(result.status).toBe("blocked");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("没有可用的 agent 处理该任务");
  });

  it("blocks routing when the mapped agent is inactive", () => {
    const { service } = repositoryWith((seed) => {
      const nova = seed.automation_agents.find((agent) => agent.agent_name === "nova");
      if (nova) nova.status = "paused";
    });

    const result = service.routeTask("task-email-analysis-001");

    expect(result.status).toBe("blocked");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("没有可用的 agent 处理该任务");
  });

  it("uses active routing policies and ignores inactive policies", () => {
    const { repository, service } = repositoryWith();
    const activePolicies = repository.getAgentRoutingPolicies().filter((policy) => policy.task_type === "email_analysis" && policy.status === "active");
    const inactivePolicies = repository.getAgentRoutingPolicies().filter((policy) => policy.task_type === "email_analysis" && policy.status === "inactive");

    expect(activePolicies[0]?.preferred_agent_name).toBe("nova");
    expect(inactivePolicies.some((policy) => policy.preferred_agent_name === "email-agent")).toBe(true);

    const result = service.routeTask("task-email-analysis-001");
    const assignedAgent = repository.getAutomationAgents().find((agent) => agent.id === result.entity?.assigned_agent_id);
    expect(assignedAgent?.agent_name).toBe("nova");
  });

  it("blocks routing when no active policy matches the task", () => {
    const { service } = repositoryWith((seed) => {
      seed.agent_routing_policies = seed.agent_routing_policies.map((policy) =>
        policy.task_type === "email_analysis" ? { ...policy, status: "inactive" } : policy
      );
    });

    const result = service.routeTask("task-email-analysis-001");

    expect(result.status).toBe("blocked");
    expect(result.reason).toBe("没有可用的 routing policy 处理该任务");
  });
});
