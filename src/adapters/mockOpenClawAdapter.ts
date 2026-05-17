import { mockData } from "../data/mockData";
import type {
  BlockedMockResult,
  OpenClawAdapter,
  OpenClawCliDryRunResult,
  OpenClawDryRunBoundaryStatus,
  StructuredAdapterResult
} from "./types";
import type { AutomationAgent, AutomationTask, Lead } from "../types/domain";
import type { OpenClawCliDryRunSafetyCheck, OpenClawTaskPayload, OpenClawTaskResult } from "../types/openClawContract";

export const MOCK_OPENCLAW_ADAPTER_NOTICE =
  "MOCK ONLY: mockOpenClawAdapter never launches OpenClaw workspaces or calls real agents.";

export function getMockAgents(): AutomationAgent[] {
  return mockData.automation_agents;
}

export function getMockOpenClawLeads(): Lead[] {
  return mockData.leads.filter((lead) => lead.source_type === "openclaw");
}

export function getMockAgentTasks(): AutomationTask[] {
  return mockData.automation_tasks.filter((task) => Boolean(task.assigned_agent_id));
}

function now(): string {
  return new Date().toISOString();
}

export function mockExecuteTask(payload: OpenClawTaskPayload): StructuredAdapterResult<OpenClawTaskResult> {
  const result: OpenClawTaskResult = {
    task_id: payload.task_id,
    agent_name: payload.agent_name,
    task_type: payload.task_type,
    status: "success",
    summary: `Mock ${payload.task_type} completed`,
    suggested_action:
      payload.task_type === "email_analysis"
        ? "Create reply draft and follow-up task"
        : "Review mock task result inside Automation Hub",
    generated_draft: payload.task_type === "reply_draft" ? "Mock draft only. Human review required before any send." : null,
    extracted_entities: {
      lead_id: payload.target.lead_id,
      email_message_id: payload.target.email_message_id
    },
    next_steps: ["write_result_to_automation_hub", "human_review_if_needed"],
    requires_human_approval: payload.human_approval_required,
    risk_level: payload.risk_level,
    blocked_reason: null,
    error_message: null,
      result_json: {
        mock: true,
        agent_name: payload.agent_name,
        task_type: payload.task_type,
        summary: `Mock ${payload.task_type} completed`
      },
      mock: true,
      completed_at: now()
  } as OpenClawTaskResult & { mock: true };

  return {
    status: "success",
    ok: true,
    blocked: false,
    mock: true,
    data: result
  };
}

export function mockExecuteTaskDryRun(payload: OpenClawTaskPayload): StructuredAdapterResult<OpenClawTaskResult> {
  return {
    status: "dry_run",
    ok: true,
    blocked: false,
    mock: true,
    data: {
      task_id: payload.task_id,
      agent_name: payload.agent_name,
      task_type: payload.task_type,
      status: "dry_run",
      summary: `Dry-run ${payload.task_type} prepared without real OpenClaw execution.`,
      suggested_action: "Review dry-run result in Automation Hub.",
      generated_draft: null,
      extracted_entities: {},
      next_steps: ["review_dry_run_result"],
      requires_human_approval: payload.human_approval_required,
      risk_level: payload.risk_level,
      blocked_reason: null,
      error_message: null,
      result_json: { mock: true, dry_run: true },
      completed_at: now()
    }
  };
}

export function mockExecuteExternalCommand(): BlockedMockResult {
  return {
    status: "blocked",
    ok: false,
    blocked: true,
    mock: true,
    reason: "Blocked by safety rules: mockOpenClawAdapter never executes real external commands."
  };
}

export function getMockOpenClawAdapterMode() {
  return mockOpenClawAdapter.mode;
}

export function getMockDryRunBoundaryStatus(): OpenClawDryRunBoundaryStatus {
  return {
    adapter_mode: mockOpenClawAdapter.mode,
    dry_run_supported: true,
    dry_run_placeholder: mockOpenClawAdapter.mode !== "mock",
    real_execution_enabled: false,
    email_send_enabled: false,
    hubspot_write_enabled: false,
    external_command_blocked: true,
    direct_hubspot_update_blocked: true
  };
}

export function validateMockDryRunCapability(): StructuredAdapterResult<OpenClawDryRunBoundaryStatus> {
  return {
    status: "dry_run",
    ok: true,
    blocked: false,
    mock: true,
    data: getMockDryRunBoundaryStatus()
  };
}

export async function mockWriteTaskPayloadFile(): Promise<StructuredAdapterResult<{ input_file_path: string }>> {
  return {
    status: "blocked",
    ok: false,
    blocked: true,
    mock: true,
    reason: "Mock mode does not write CLI dry-run files. Use dry_run mode for local file dry-run."
  };
}

export async function mockRunCliDryRunWrapper(payload: OpenClawTaskPayload): Promise<OpenClawCliDryRunResult> {
  return {
    status: "blocked",
    ok: false,
    blocked: true,
    mock: true,
    input_file_path: "",
    output_file_path: "",
    adapter_mode: mockOpenClawAdapter.mode,
    safety_check_passed: false,
    reason: `Mock mode blocked CLI dry-run wrapper for ${payload.task_id}. Use dry_run mode.`
  };
}

export function getMockLastCliDryRunResult(): OpenClawCliDryRunResult | null {
  return null;
}

export function getMockCliDryRunStatus() {
  return {
    adapter_mode: mockOpenClawAdapter.mode,
    available: mockOpenClawAdapter.mode === "dry_run",
    dry_run_supported: true,
    real_execution_enabled: false as const,
    wrapper_available: mockOpenClawAdapter.mode === "dry_run",
    last_input_file_path: null,
    last_output_file_path: null,
    last_task_id: null,
    last_agent_name: null,
    last_task_type: null,
    last_status: null,
    last_blocked_reason: null,
    last_error_message: null,
    last_safety_check: null,
    last_run_at: null
  };
}

export function getMockLastCliDryRunFilePaths() {
  return {
    input_file_path: null,
    output_file_path: null
  };
}

export function getMockLastSafetyCheck(): OpenClawCliDryRunSafetyCheck | null {
  return null;
}

export function mockDirectHubSpotUpdateFromOpenClaw(): BlockedMockResult {
  return {
    status: "blocked",
    ok: false,
    blocked: true,
    mock: true,
    reason: "Blocked by safety rules: OpenClaw cannot update HubSpot outside Automation Hub sync rules."
  };
}

export const mockOpenClawAdapter: OpenClawAdapter = {
  adapterName: "mockOpenClawAdapter",
  isMock: true,
  supportsDryRun: true,
  mode: "mock",
  getAgents: getMockAgents,
  getAgentTasks: getMockAgentTasks,
  executeTaskMock: mockExecuteTask,
  executeTaskDryRun: mockExecuteTaskDryRun,
  validateDryRunCapability: validateMockDryRunCapability,
  getOpenClawAdapterMode: getMockOpenClawAdapterMode,
  getDryRunBoundaryStatus: getMockDryRunBoundaryStatus,
  writeTaskPayloadFile: mockWriteTaskPayloadFile,
  runCliDryRunWrapper: mockRunCliDryRunWrapper,
  getLastCliDryRunResult: getMockLastCliDryRunResult,
  getCliDryRunStatus: getMockCliDryRunStatus,
  getLastCliDryRunFilePaths: getMockLastCliDryRunFilePaths,
  getLastSafetyCheck: getMockLastSafetyCheck,
  executeExternalCommand: mockExecuteExternalCommand,
  directHubSpotUpdate: mockDirectHubSpotUpdateFromOpenClaw
};
