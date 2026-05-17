import { canTransition, type TransitionResult } from "./transitionGuard";
import type { Lead } from "../types/domain";

export type LeadWorkflowState =
  | "raw_lead"
  | "enriched_lead"
  | "qualified_lead"
  | "synced_to_hubspot"
  | "deal_created"
  | "customer"
  | "repeat_customer"
  | "disqualified";

const allowedLeadTransitions: Record<LeadWorkflowState, readonly LeadWorkflowState[]> = {
  raw_lead: ["enriched_lead", "disqualified"],
  enriched_lead: ["qualified_lead", "disqualified"],
  qualified_lead: ["synced_to_hubspot", "disqualified"],
  synced_to_hubspot: ["deal_created"],
  deal_created: ["customer"],
  customer: ["repeat_customer"],
  repeat_customer: [],
  disqualified: []
};

export function normalizeLeadState(status: Lead["lead_status"]): LeadWorkflowState {
  if (status === "raw" || status === "analyzing" || status === "review") return "raw_lead";
  if (status === "qualified") return "qualified_lead";
  if (status === "synced") return "synced_to_hubspot";
  if (status === "rejected") return "disqualified";
  return status;
}

export function canTransitionLead(from: Lead["lead_status"], to: LeadWorkflowState): TransitionResult {
  return canTransition(normalizeLeadState(from), to, allowedLeadTransitions);
}
