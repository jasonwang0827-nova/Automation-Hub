import { mockData } from "../data/mockData";
import type { BlockedMockResult, HubSpotAdapter } from "./types";
import type { HubSpotSyncLog } from "../types/domain";

export const MOCK_HUBSPOT_ADAPTER_NOTICE =
  "MOCK ONLY: mockHubSpotAdapter returns queued records and never writes to HubSpot.";

export function getMockHubSpotSyncQueue(): HubSpotSyncLog[] {
  return mockData.hubspot_sync_logs;
}

export function mockWriteHubSpotRecord(): BlockedMockResult {
  return {
    status: "blocked",
    ok: false,
    blocked: true,
    mock: true,
    reason: "Blocked by safety rules: real HubSpot writes must go through future approved sync rules."
  };
}

export const mockHubSpotAdapter: HubSpotAdapter = {
  adapterName: "mockHubSpotAdapter",
  isMock: true,
  supportsDryRun: true,
  mode: "mock",
  getSyncQueue: getMockHubSpotSyncQueue,
  writeRecord: mockWriteHubSpotRecord
};
