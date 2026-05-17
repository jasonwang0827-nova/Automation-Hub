import { canTransition, type TransitionResult } from "./transitionGuard";
import { sensitiveRiskTerms } from "../utils/sensitiveRiskTerms";
import type { AIReplyDraft } from "../types/domain";

export type DraftWorkflowState = "pending_review" | "approved" | "rejected" | "needs_revision" | "ready_to_send_mock_only" | "sent" | "real_sent";

const allowedDraftTransitions: Record<DraftWorkflowState, readonly DraftWorkflowState[]> = {
  pending_review: ["approved", "rejected", "needs_revision"],
  needs_revision: ["pending_review"],
  approved: ["ready_to_send_mock_only"],
  ready_to_send_mock_only: [],
  rejected: [],
  sent: [],
  real_sent: []
};

export function requiresSensitiveHumanApproval(draft: Pick<AIReplyDraft, "risk_flags" | "human_approval_required" | "risk_level">): boolean {
  return (
    draft.human_approval_required ||
    draft.risk_level === "high" ||
    draft.risk_flags.some((flag) => sensitiveRiskTerms.includes(flag as (typeof sensitiveRiskTerms)[number]))
  );
}

export function canTransitionDraft(draft: AIReplyDraft, to: DraftWorkflowState): TransitionResult {
  if (to === "sent" || to === "real_sent") {
    return {
      allowed: false,
      reason: "草稿不能自动发送，当前阶段禁止 sent / real_sent。",
      requiresHumanApproval: true,
      riskLevel: draft.risk_level,
      blockedBy: "safety"
    };
  }

  if (to === "approved" && requiresSensitiveHumanApproval(draft)) {
    return {
      allowed: false,
      reason: "高风险草稿不能自动审核通过，必须人工确认敏感内容。",
      requiresHumanApproval: true,
      riskLevel: draft.risk_level,
      blockedBy: "safety"
    };
  }

  return canTransition(draft.draft_status, to, allowedDraftTransitions);
}
