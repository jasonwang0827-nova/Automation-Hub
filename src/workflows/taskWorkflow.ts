import { canTransition, type TransitionResult } from "./transitionGuard";
import type { AutomationTask } from "../types/domain";

export type TaskWorkflowState = "pending" | "assigned" | "running" | "completed" | "failed";

const allowedTaskTransitions: Record<TaskWorkflowState, readonly TaskWorkflowState[]> = {
  pending: ["assigned", "failed"],
  assigned: ["running", "failed"],
  running: ["completed", "failed"],
  completed: [],
  failed: []
};

export function normalizeTaskState(status: AutomationTask["task_status"]): TaskWorkflowState {
  if (status === "created" || status === "waiting_for_approval" || status === "retrying" || status === "cancelled") return "pending";
  return status;
}

export function canTransitionTask(from: AutomationTask["task_status"], to: TaskWorkflowState): TransitionResult {
  return canTransition(normalizeTaskState(from), to, allowedTaskTransitions);
}
