import { mockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type { AutomationHubRepository } from "../repositories/types";
import type { HubSpotSyncLog } from "../types/domain";
import type { MutationResult } from "../types/mutation";

export interface HubSpotSyncService {
  getHubSpotSyncQueue(): HubSpotSyncLog[];
  getPendingHubSpotSyncs(): HubSpotSyncLog[];
  markHubSpotSyncReady(syncLogId: string): MutationResult<HubSpotSyncLog>;
  markHubSpotSyncMockBlocked(syncLogId: string): MutationResult<HubSpotSyncLog>;
  attemptHubSpotRealSync(syncLogId: string): MutationResult<HubSpotSyncLog>;
}

export function createHubSpotSyncService(repository: AutomationHubRepository = mockAutomationHubRepository): HubSpotSyncService {
  return {
    getHubSpotSyncQueue: () => repository.getHubSpotSyncLogs(),
    getPendingHubSpotSyncs: () => repository.getPendingHubSpotSyncItems(),
    markHubSpotSyncReady: repository.markHubSpotSyncReady,
    markHubSpotSyncMockBlocked: repository.markHubSpotSyncMockBlocked,
    attemptHubSpotRealSync: repository.attemptHubSpotRealSync
  };
}

export const hubSpotSyncService = createHubSpotSyncService();

export const getHubSpotSyncQueue = hubSpotSyncService.getHubSpotSyncQueue;
export const getPendingHubSpotSyncs = hubSpotSyncService.getPendingHubSpotSyncs;
