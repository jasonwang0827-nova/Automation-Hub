import { mockOpenClawAdapter } from "../adapters/mockOpenClawAdapter";
import type { OpenClawAdapter } from "../adapters/types";
import { mockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type { AutomationHubRepository } from "../repositories/types";
import { createOpenClawContractService } from "./openClawContractService";
import type { AgentRoutingPolicy, AutomationAgent, AutomationTask, ID, Nullable, RiskLevel } from "../types/domain";
import { mutationBlocked, mutationFailed, type MutationResult } from "../types/mutation";

const unavailableAgentReason = "没有可用的 agent 处理该任务";
const highRiskExecutionReason = "高风险任务需要人工审批，不能自动执行";
const unavailablePolicyReason = "没有可用的 routing policy 处理该任务";

const riskRank: Record<RiskLevel, number> = {
  low: 1,
  medium: 2,
  high: 3
};

export interface TaskRouterService {
  getAutomationTasks(): AutomationTask[];
  getRoutingPolicies(): AgentRoutingPolicy[];
  getMatchingPolicy(task: AutomationTask): AgentRoutingPolicy | undefined;
  getEligibleAgents(task: AutomationTask): AutomationAgent[];
  activatePolicy(policyId: string): MutationResult<AgentRoutingPolicy>;
  deactivatePolicy(policyId: string): MutationResult<AgentRoutingPolicy>;
  updatePolicyApprovalFlag(policyId: string, requiresHumanApproval: boolean): MutationResult<AgentRoutingPolicy>;
  updatePolicyRiskLimit(policyId: string, riskLevelLimit: AgentRoutingPolicy["risk_level_limit"]): MutationResult<AgentRoutingPolicy>;
  attemptEnableHighRiskAutoExecute(policyId: string): MutationResult<AgentRoutingPolicy>;
  routeTask(taskId: string): MutationResult<AutomationTask>;
  executeTaskMock(taskId: string): MutationResult<AutomationTask>;
  completeTaskWithMockResult(taskId: string): MutationResult<AutomationTask>;
  assignAutomationTask(taskId: string, agentId: string): MutationResult<AutomationTask>;
  completeAutomationTask(taskId: string, result: Record<string, unknown>): MutationResult<AutomationTask>;
  failAutomationTask(taskId: string, errorMessage: string): MutationResult<AutomationTask>;
}

function getTaskBusinessContext(repository: AutomationHubRepository, task: AutomationTask): {
  businessUnitId: Nullable<ID>;
  clientId: Nullable<ID>;
} {
  const lead = repository.getLeads().find((item) => item.id === task.lead_id);
  if (lead) return { businessUnitId: lead.business_unit_id, clientId: lead.client_id };

  const customer = repository.getCustomers().find((item) => item.id === task.customer_id);
  if (customer) return { businessUnitId: customer.business_unit_id, clientId: customer.client_id };

  const email = repository.getEmailMessages().find((item) => item.id === task.email_message_id);
  if (email) return { businessUnitId: email.business_unit_id, clientId: email.client_id };

  const account = repository.getMailAccounts().find((item) => item.id === task.source_account_id);
  if (account) return { businessUnitId: account.business_unit_id, clientId: account.client_id };

  return { businessUnitId: null, clientId: null };
}

function canAgentHandleTask(repository: AutomationHubRepository, task: AutomationTask, agent: AutomationAgent): boolean {
  const context = getTaskBusinessContext(repository, task);
  const sameBusinessUnit = !context.businessUnitId || agent.business_unit_id === context.businessUnitId;
  const sameClientOrGlobal = agent.client_id === null || agent.client_id === context.clientId;

  return agent.status === "online" && agent.capabilities.includes(task.task_type) && sameBusinessUnit && sameClientOrGlobal;
}

function canPolicyHandleTask(
  repository: AutomationHubRepository,
  task: AutomationTask,
  policy: AgentRoutingPolicy
): boolean {
  const context = getTaskBusinessContext(repository, task);
  const sameBusinessUnit = policy.business_unit_id === null || !context.businessUnitId || policy.business_unit_id === context.businessUnitId;
  const sameClient = policy.client_id === null || policy.client_id === context.clientId;
  const priorityMatches = policy.priority === "any" || policy.priority === task.priority;
  const riskAllowed = riskRank[task.risk_level] <= riskRank[policy.risk_level_limit];

  return (
    policy.status === "active" &&
    policy.task_type === task.task_type &&
    sameBusinessUnit &&
    sameClient &&
    priorityMatches &&
    riskAllowed
  );
}

function findTask(repository: AutomationHubRepository, taskId: string): AutomationTask {
  const task = repository.getAutomationTasks().find((item) => item.id === taskId);
  if (!task) throw new Error(`Task not found: ${taskId}`);
  return task;
}

function createBlockedTaskResult(
  repository: AutomationHubRepository,
  task: AutomationTask,
  reason: string,
  blockedBy: "permission" | "lifecycle" | "safety"
): MutationResult<AutomationTask> {
  const timelineResult = repository.addActivityTimelineItem({
    entity_type: "automation_task",
    entity_id: task.id,
    event_type: "transition_blocked",
    actor_type: "system",
    actor_id: "agent-router",
    summary: reason,
    action: "agent_router",
    result: "blocked",
    reason,
    blockedBy
  });

  return mutationBlocked({
    reason,
    blockedBy,
    requiresHumanApproval: task.human_approval_required || task.risk_level === "high",
    riskLevel: task.risk_level,
    entity: task,
    timelineItem: timelineResult.entity
  });
}

export function createTaskRouterService(
  repository: AutomationHubRepository = mockAutomationHubRepository,
  openClawAdapter: OpenClawAdapter = mockOpenClawAdapter
): TaskRouterService {
  const openClawContractService = createOpenClawContractService(repository, openClawAdapter.mode);
  const getEligibleAgents = (task: AutomationTask) =>
    repository.getAutomationAgents().filter((agent) => canAgentHandleTask(repository, task, agent));

  const getMatchingPolicy = (task: AutomationTask) =>
    repository.getAgentRoutingPolicies().find((policy) => canPolicyHandleTask(repository, task, policy));

  const findRoutableAgent = (task: AutomationTask, policy: AgentRoutingPolicy) => {
    const candidateNames = [policy.preferred_agent_name, ...policy.fallback_agent_names];
    for (const agentName of candidateNames) {
      const agent = repository.getAutomationAgents().find((item) => item.agent_name === agentName);
      if (agent && canAgentHandleTask(repository, task, agent)) return agent;
    }
    return undefined;
  };

  const routeTask = (taskId: string): MutationResult<AutomationTask> => {
    try {
      const task = findTask(repository, taskId);
      const policy = getMatchingPolicy(task);

      if (!policy) {
        return createBlockedTaskResult(repository, task, unavailablePolicyReason, "permission");
      }

      const agent = findRoutableAgent(task, policy);
      if (!agent) {
        return createBlockedTaskResult(repository, task, unavailableAgentReason, "permission");
      }

      if (task.assigned_agent_id === agent.id && task.task_status === "assigned") {
        return repository.assignTaskToAgent(task.id, agent.id);
      }

      return repository.assignTaskToAgent(task.id, agent.id);
    } catch (error) {
      return mutationFailed(error instanceof Error ? error.message : String(error));
    }
  };

  const executeTaskMock = (taskId: string): MutationResult<AutomationTask> => {
    try {
      const task = findTask(repository, taskId);
      if (task.risk_level === "high" || task.human_approval_required) {
        return createBlockedTaskResult(repository, task, highRiskExecutionReason, "safety");
      }

      if (task.task_status === "pending" || task.task_status === "created" || task.task_status === "retrying") {
        const routed = routeTask(task.id);
        if (!routed.allowed) return routed;
      }

      return repository.markTaskRunning(task.id);
    } catch (error) {
      return mutationFailed(error instanceof Error ? error.message : String(error));
    }
  };

  const completeTaskWithMockResult = (taskId: string): MutationResult<AutomationTask> => {
    try {
      const task = findTask(repository, taskId);
      if (task.risk_level === "high" || task.human_approval_required) {
        return createBlockedTaskResult(repository, task, highRiskExecutionReason, "safety");
      }

      if (task.task_status === "pending" || task.task_status === "created" || task.task_status === "retrying") {
        const routed = routeTask(task.id);
        if (!routed.allowed) return routed;
      }

      if (task.task_status === "assigned") {
        const running = repository.markTaskRunning(task.id);
        if (!running.allowed) return running;
      }

      const assignedAgent = repository.getAutomationAgents().find((agent) => agent.id === task.assigned_agent_id);
      if (!assignedAgent) {
        return createBlockedTaskResult(repository, task, unavailableAgentReason, "permission");
      }

      const payload = openClawContractService.buildOpenClawTaskPayload(task.id);
      const adapterResult =
        openClawAdapter.mode === "dry_run"
          ? openClawAdapter.executeTaskDryRun(payload)
          : openClawAdapter.executeTaskMock(payload);
      if (!adapterResult.ok || !adapterResult.data) {
        return createBlockedTaskResult(repository, task, adapterResult.reason ?? unavailableAgentReason, "permission");
      }

      return repository.markTaskCompleted(task.id, adapterResult.data as unknown as Record<string, unknown>);
    } catch (error) {
      return mutationFailed(error instanceof Error ? error.message : String(error));
    }
  };

  return {
    getAutomationTasks: () => repository.getAutomationTasks(),
    getRoutingPolicies: () => repository.getAgentRoutingPolicies(),
    getMatchingPolicy,
    getEligibleAgents,
    activatePolicy: repository.activateAgentRoutingPolicy,
    deactivatePolicy: repository.deactivateAgentRoutingPolicy,
    updatePolicyApprovalFlag: repository.updateAgentRoutingPolicyApprovalFlag,
    updatePolicyRiskLimit: repository.updateAgentRoutingPolicyRiskLimit,
    attemptEnableHighRiskAutoExecute: repository.attemptEnableHighRiskAutoExecute,
    routeTask,
    executeTaskMock,
    completeTaskWithMockResult,
    assignAutomationTask: repository.assignTaskToAgent,
    completeAutomationTask: repository.markTaskCompleted,
    failAutomationTask: repository.markTaskFailed
  };
}

export const taskRouterService = createTaskRouterService();

export const getAutomationTasks = taskRouterService.getAutomationTasks;
export const getEligibleAgents = taskRouterService.getEligibleAgents;
