import type { BlockedBy, RiskLevel } from "../types/domain";

export interface TransitionResult {
  allowed: boolean;
  reason?: string;
  requiresHumanApproval?: boolean;
  riskLevel?: RiskLevel;
  blockedBy?: BlockedBy;
}

export function canTransition<TState extends string>(
  from: TState,
  to: TState,
  allowedTransitions: Partial<Record<TState, readonly TState[]>>,
  blockedReason = `当前状态不允许从 ${from} 流转到 ${to}`
): TransitionResult {
  const allowed = allowedTransitions[from]?.includes(to) ?? false;
  return allowed ? { allowed: true } : { allowed: false, reason: blockedReason, blockedBy: "lifecycle" };
}

export function assertTransitionAllowed(result: TransitionResult): void {
  if (!result.allowed) {
    throw new Error(getBlockedReason(result));
  }
}

export function getBlockedReason(result: TransitionResult): string {
  return result.reason ?? "当前状态不允许该流转";
}
