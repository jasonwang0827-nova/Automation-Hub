import type {
  AutomationAgent,
  AutomationTask,
  EmailMessage,
  HubSpotSyncLog,
  MailAccount,
  MailMessageFetchResult,
  MailReadOnlyStatus
} from "../types/domain";
import type { EnvironmentMode } from "../config/environment";
import type {
  OpenClawCliDryRunSafetyCheck,
  OpenClawCliDryRunStatus,
  OpenClawTaskPayload,
  OpenClawTaskResult
} from "../types/openClawContract";

export type AdapterResultStatus = "success" | "blocked" | "failed" | "dry_run";

export interface StructuredAdapterResult<T = unknown> {
  status: AdapterResultStatus;
  ok: boolean;
  blocked: boolean;
  mock: boolean;
  data?: T;
  reason?: string;
  errorMessage?: string;
}

export interface OpenClawDryRunBoundaryStatus {
  adapter_mode: EnvironmentMode;
  dry_run_supported: boolean;
  dry_run_placeholder: boolean;
  real_execution_enabled: false;
  email_send_enabled: false;
  hubspot_write_enabled: false;
  external_command_blocked: boolean;
  direct_hubspot_update_blocked: boolean;
}

export interface OpenClawCliDryRunResult {
  status: AdapterResultStatus;
  ok: boolean;
  blocked: boolean;
  mock: boolean;
  input_file_path: string;
  output_file_path: string;
  adapter_mode: EnvironmentMode;
  safety_check_passed: boolean;
  data?: OpenClawTaskResult;
  reason?: string;
  errorMessage?: string;
}

export interface BlockedMockResult extends StructuredAdapterResult<never> {
  status: "blocked";
  ok: false;
  blocked: true;
  mock: true;
  reason: string;
}

export interface EmailFetchOptions {
  limit?: number;
  since?: string;
  dryRun?: boolean;
}

export interface EmailFetchResult {
  account_id: string;
  status: "success" | "blocked" | "failed";
  messages: MailMessageFetchResult[];
  fetched_count: number;
  read_only: true;
  send_enabled: false;
  real_send_enabled: false;
  reason?: string;
  errorMessage?: string;
}

export interface EmailSendAttemptResult extends BlockedMockResult {
  account_id?: string;
  read_only: true;
  send_enabled: false;
  real_send_enabled: false;
}

export interface EmailReadOnlyAdapter {
  getAdapterMode(): EnvironmentMode;
  validateReadOnlyCapability(accountId: string): StructuredAdapterResult<{
    account_id: string;
    read_only: true;
    send_enabled: false;
    real_send_enabled: false;
  }>;
  fetchMessagesReadOnly(accountId: string, options?: EmailFetchOptions): EmailFetchResult;
  getLastFetchStatus(accountId: string): MailReadOnlyStatus | null;
  attemptSendEmailBlocked(payload?: Record<string, unknown>): EmailSendAttemptResult;
}

export interface AdapterContractRequirement {
  id: string;
  description: string;
  mandatory: true;
}

export const adapterContractRequirements = [
  {
    id: "structured-results",
    description: "All real adapters must return structured results instead of plain true/false.",
    mandatory: true
  },
  {
    id: "mock-or-dry-run-mode",
    description: "All real adapters must support mock mode or dry-run mode.",
    mandatory: true
  },
  {
    id: "email-send-approval-boundary",
    description: "EmailAdapter may read messages, but real sending must go through a human-approved send flow.",
    mandatory: true
  },
  {
    id: "hubspot-service-boundary",
    description: "HubSpotAdapter may only be called by the HubSpot Sync Service boundary.",
    mandatory: true
  },
  {
    id: "openclaw-task-boundary",
    description: "OpenClawAdapter may only execute Automation Hub dispatched tasks.",
    mandatory: true
  },
  {
    id: "openclaw-no-direct-hubspot",
    description: "OpenClawAdapter must not directly update HubSpot.",
    mandatory: true
  }
] as const satisfies readonly AdapterContractRequirement[];

export interface EmailAdapter extends EmailReadOnlyAdapter {
  readonly adapterName: string;
  readonly isMock: boolean;
  readonly supportsDryRun: boolean;
  readonly mode: EnvironmentMode;
  getMailAccounts(): MailAccount[];
  getEmailMessages(): EmailMessage[];
  sendEmail(): BlockedMockResult;
}

export interface OpenClawAdapter {
  readonly adapterName: string;
  readonly isMock: boolean;
  readonly supportsDryRun: boolean;
  readonly mode: EnvironmentMode;
  getAgents(): AutomationAgent[];
  getAgentTasks(): AutomationTask[];
  executeTaskMock(payload: OpenClawTaskPayload): StructuredAdapterResult<OpenClawTaskResult>;
  executeTaskDryRun(payload: OpenClawTaskPayload): StructuredAdapterResult<OpenClawTaskResult>;
  validateDryRunCapability(): StructuredAdapterResult<OpenClawDryRunBoundaryStatus>;
  getOpenClawAdapterMode(): EnvironmentMode;
  getDryRunBoundaryStatus(): OpenClawDryRunBoundaryStatus;
  writeTaskPayloadFile(payload: OpenClawTaskPayload): Promise<StructuredAdapterResult<{ input_file_path: string }>>;
  runCliDryRunWrapper(payload: OpenClawTaskPayload): Promise<OpenClawCliDryRunResult>;
  getLastCliDryRunResult(): OpenClawCliDryRunResult | null;
  getCliDryRunStatus(): OpenClawCliDryRunStatus;
  getLastCliDryRunFilePaths(): { input_file_path: string | null; output_file_path: string | null };
  getLastSafetyCheck(): OpenClawCliDryRunSafetyCheck | null;
  executeExternalCommand(): BlockedMockResult;
  directHubSpotUpdate(): BlockedMockResult;
}

export interface HubSpotAdapter {
  readonly adapterName: string;
  readonly isMock: boolean;
  readonly supportsDryRun: boolean;
  readonly mode: EnvironmentMode;
  getSyncQueue(): HubSpotSyncLog[];
  writeRecord(): BlockedMockResult;
}

export function getAdapterContractRequirements(): readonly AdapterContractRequirement[] {
  return adapterContractRequirements;
}
