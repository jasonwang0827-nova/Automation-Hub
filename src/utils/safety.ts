import { sensitiveRiskTerms } from "./sensitiveRiskTerms";

export function isSensitiveRiskFlag(flag: string): boolean {
  return sensitiveRiskTerms.includes(flag as (typeof sensitiveRiskTerms)[number]);
}

export function assertDraftIsPendingReview(status: string): void {
  if (status !== "pending_review") {
    throw new Error("Safety violation: AI drafts must default to pending_review.");
  }
}
