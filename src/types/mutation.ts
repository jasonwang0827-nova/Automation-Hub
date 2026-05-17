import type { ActivityTimelineItem, BlockedBy, RiskLevel } from "./domain";

export type MutationStatus = "success" | "blocked" | "failed";

export interface MutationResult<T> {
  status: MutationStatus;
  allowed: boolean;
  entity?: T;
  reason?: string;
  blockedBy?: BlockedBy;
  requiresHumanApproval?: boolean;
  riskLevel?: RiskLevel;
  timelineItem?: ActivityTimelineItem;
  errorMessage?: string;
}

export function mutationSuccess<T>(entity: T, timelineItem?: ActivityTimelineItem): MutationResult<T> {
  return {
    status: "success",
    allowed: true,
    entity,
    timelineItem
  };
}

export function mutationBlocked<T>(params: {
  reason: string;
  blockedBy?: BlockedBy;
  requiresHumanApproval?: boolean;
  riskLevel?: RiskLevel;
  entity?: T;
  timelineItem?: ActivityTimelineItem;
}): MutationResult<T> {
  return {
    status: "blocked",
    allowed: false,
    reason: params.reason,
    blockedBy: params.blockedBy,
    requiresHumanApproval: params.requiresHumanApproval,
    riskLevel: params.riskLevel,
    entity: params.entity,
    timelineItem: params.timelineItem
  };
}

export function mutationFailed<T>(errorMessage: string, entity?: T): MutationResult<T> {
  return {
    status: "failed",
    allowed: false,
    errorMessage,
    entity
  };
}
