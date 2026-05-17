import { canTransition, type TransitionResult } from "./transitionGuard";
import type { FollowUpTask } from "../types/domain";

export type FollowUpWorkflowState = "open" | "rescheduled" | "completed";

const allowedFollowUpTransitions: Record<FollowUpWorkflowState, readonly FollowUpWorkflowState[]> = {
  open: ["completed", "rescheduled"],
  rescheduled: ["completed", "open"],
  completed: []
};

export function normalizeFollowUpState(status: FollowUpTask["task_status"]): FollowUpWorkflowState {
  if (status === "in_progress" || status === "cancelled") return "open";
  return status;
}

export function canTransitionFollowUp(from: FollowUpTask["task_status"], to: FollowUpWorkflowState): TransitionResult {
  return canTransition(normalizeFollowUpState(from), to, allowedFollowUpTransitions);
}
