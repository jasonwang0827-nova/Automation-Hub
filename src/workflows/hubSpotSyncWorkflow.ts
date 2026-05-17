import { canTransition, type TransitionResult } from "./transitionGuard";
import type { HubSpotSyncLog } from "../types/domain";

export type HubSpotSyncWorkflowState = "queued" | "ready" | "mock_blocked" | "synced";

const allowedHubSpotSyncTransitions: Record<HubSpotSyncWorkflowState, readonly HubSpotSyncWorkflowState[]> = {
  queued: ["ready", "mock_blocked"],
  ready: ["mock_blocked"],
  mock_blocked: [],
  synced: []
};

export function normalizeHubSpotSyncState(status: HubSpotSyncLog["sync_status"]): HubSpotSyncWorkflowState {
  if (status === "pending" || status === "needs_approval" || status === "approved" || status === "syncing" || status === "retrying") return "queued";
  if (status === "failed" || status === "skipped") return "mock_blocked";
  return status;
}

export function canTransitionHubSpotSync(from: HubSpotSyncLog["sync_status"], to: HubSpotSyncWorkflowState): TransitionResult {
  if (to === "synced") {
    return {
      allowed: false,
      reason: "当前阶段不允许真实同步 HubSpot，只能进入 mock_blocked。",
      blockedBy: "mock_boundary"
    };
  }
  return canTransition(normalizeHubSpotSyncState(from), to, allowedHubSpotSyncTransitions);
}
