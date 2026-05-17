import { getMockAgentTasks, getMockAgents } from "./mockOpenClawAdapter";
import type {
  BlockedMockResult,
  OpenClawAdapter,
  OpenClawCliDryRunResult,
  OpenClawDryRunBoundaryStatus,
  StructuredAdapterResult
} from "./types";
import type { AutomationAgent, AutomationTask } from "../types/domain";
import type { OpenClawCliDryRunSafetyCheck, OpenClawTaskPayload, OpenClawTaskResult } from "../types/openClawContract";

export const OPENCLAW_CLI_DRY_RUN_ADAPTER_NOTICE =
  "DRY-RUN ONLY: openClawCliDryRunAdapter writes local JSON files and runs the safe dry-run wrapper only.";

const DRY_RUN_DIR = "/Users/jason/Nova/Automation Hub/.openclaw-dry-run";

let lastCliDryRunResult: OpenClawCliDryRunResult | null = null;
let lastSafetyCheck: OpenClawCliDryRunSafetyCheck | null = null;

function timestamp(): string {
  return `${new Date().toISOString().replace(/[:.]/g, "-")}-${Math.random().toString(16).slice(2)}`;
}

export function getOpenClawCliDryRunFilePaths(taskId: string): { input_file_path: string; output_file_path: string } {
  const stamp = timestamp();
  return {
    input_file_path: `${DRY_RUN_DIR}/${taskId}-${stamp}.input.json`,
    output_file_path: `${DRY_RUN_DIR}/${taskId}-${stamp}.result.json`
  };
}

function boundaryStatus(): OpenClawDryRunBoundaryStatus {
  return {
    adapter_mode: "dry_run",
    dry_run_supported: true,
    dry_run_placeholder: false,
    real_execution_enabled: false,
    email_send_enabled: false,
    hubspot_write_enabled: false,
    external_command_blocked: true,
    direct_hubspot_update_blocked: true
  };
}

function blocked(reason: string): BlockedMockResult {
  return {
    status: "blocked",
    ok: false,
    blocked: true,
    mock: true,
    reason
  };
}

function safetyCheckFromPayload(payload: OpenClawTaskPayload, passed: boolean): OpenClawCliDryRunSafetyCheck {
  return {
    allow_send_email: payload.safety.allow_send_email,
    allow_hubspot_update: payload.safety.allow_hubspot_update,
    allow_external_command: payload.safety.allow_external_command,
    allow_auto_reply: payload.safety.allow_auto_reply,
    require_human_approval: payload.safety.require_human_approval,
    no_real_external_calls: payload.safety.no_real_external_calls,
    no_email_send: payload.safety.no_email_send,
    no_direct_hubspot_update: payload.safety.no_direct_hubspot_update,
    no_external_command: payload.safety.no_external_command,
    passed
  };
}

function cliStatus() {
  return {
    adapter_mode: "dry_run" as const,
    available: true,
    dry_run_supported: true,
    real_execution_enabled: false as const,
    wrapper_available: true,
    last_input_file_path: lastCliDryRunResult?.input_file_path ?? null,
    last_output_file_path: lastCliDryRunResult?.output_file_path ?? null,
    last_task_id: lastCliDryRunResult?.data?.task_id ?? null,
    last_agent_name: lastCliDryRunResult?.data?.agent_name ?? null,
    last_task_type: lastCliDryRunResult?.data?.task_type ?? null,
    last_status: lastCliDryRunResult?.data?.status ?? lastCliDryRunResult?.status ?? null,
    last_blocked_reason: lastCliDryRunResult?.reason ?? lastCliDryRunResult?.data?.blocked_reason ?? null,
    last_error_message: lastCliDryRunResult?.errorMessage ?? lastCliDryRunResult?.data?.error_message ?? null,
    last_safety_check: lastSafetyCheck,
    last_run_at: lastCliDryRunResult?.data?.completed_at ?? null
  };
}

export const openClawCliDryRunAdapter: OpenClawAdapter = {
  adapterName: "openClawCliDryRunAdapter",
  isMock: false,
  supportsDryRun: true,
  mode: "dry_run",
  getAgents: (): AutomationAgent[] => getMockAgents(),
  getAgentTasks: (): AutomationTask[] => getMockAgentTasks(),
  executeTaskMock: (payload: OpenClawTaskPayload): StructuredAdapterResult<OpenClawTaskResult> => ({
    status: "dry_run",
    ok: true,
    blocked: false,
    mock: true,
    data: {
      task_id: payload.task_id,
      agent_name: payload.agent_name,
      task_type: payload.task_type,
      status: "dry_run",
      summary: "CLI dry-run adapter does not run mock completion; use executeTaskDryRun.",
      suggested_action: "Run CLI dry-run wrapper.",
      generated_draft: null,
      extracted_entities: {},
      next_steps: ["run_cli_dry_run_wrapper"],
      requires_human_approval: true,
      risk_level: payload.risk_level,
      blocked_reason: null,
      error_message: null,
      result_json: { dry_run: true, cli_adapter: true },
      completed_at: new Date().toISOString()
    }
  }),
  executeTaskDryRun: (payload: OpenClawTaskPayload): StructuredAdapterResult<OpenClawTaskResult> => ({
    status: "dry_run",
    ok: true,
    blocked: false,
    mock: true,
    data: {
      task_id: payload.task_id,
      agent_name: payload.agent_name,
      task_type: payload.task_type,
      status: "dry_run",
      summary: `CLI dry-run payload prepared for ${payload.task_type}; real OpenClaw was not executed.`,
      suggested_action: "Review CLI dry-run wrapper output.",
      generated_draft: null,
      extracted_entities: {},
      next_steps: ["review_cli_dry_run_result"],
      requires_human_approval: true,
      risk_level: payload.risk_level,
      blocked_reason: null,
      error_message: null,
      result_json: { dry_run: true, cli_adapter: true, real_openclaw_executed: false },
      completed_at: new Date().toISOString()
    }
  }),
  validateDryRunCapability: (): StructuredAdapterResult<OpenClawDryRunBoundaryStatus> => ({
    status: "dry_run",
    ok: true,
    blocked: false,
    mock: true,
    data: boundaryStatus()
  }),
  getOpenClawAdapterMode: () => "dry_run",
  getDryRunBoundaryStatus: boundaryStatus,
  writeTaskPayloadFile: async (payload: OpenClawTaskPayload) => {
    const { input_file_path } = getOpenClawCliDryRunFilePaths(payload.task_id);
    try {
      const [{ mkdir, writeFile }, { dirname }] = await Promise.all([import("node:fs/promises"), import("node:path")]);
      await mkdir(dirname(input_file_path), { recursive: true });
      await writeFile(input_file_path, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
      return {
        status: "dry_run",
        ok: true,
        blocked: false,
        mock: true,
        data: { input_file_path }
      };
    } catch (error) {
      return {
        status: "failed",
        ok: false,
        blocked: false,
        mock: true,
        errorMessage: error instanceof Error ? error.message : String(error)
      };
    }
  },
  runCliDryRunWrapper: async (payload: OpenClawTaskPayload): Promise<OpenClawCliDryRunResult> => {
    const paths = getOpenClawCliDryRunFilePaths(payload.task_id);
    try {
      const wrapperPath = "../../scripts/openclaw-dry-run-wrapper.ts";
      const [{ mkdir, writeFile, readFile }, { dirname }, wrapper] = await Promise.all([
        import("node:fs/promises"),
        import("node:path"),
        import(/* @vite-ignore */ wrapperPath)
      ]);
      await mkdir(dirname(paths.input_file_path), { recursive: true });
      await writeFile(paths.input_file_path, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
      const wrapperResult = await wrapper.runOpenClawDryRunWrapper(paths.input_file_path, paths.output_file_path);
      const output = JSON.parse(await readFile(paths.output_file_path, "utf8")) as OpenClawTaskResult;
      lastSafetyCheck = safetyCheckFromPayload(payload, !wrapperResult.blocked);
      lastCliDryRunResult = {
        status: output.status,
        ok: output.status === "dry_run",
        blocked: output.status === "blocked",
        mock: true,
        input_file_path: paths.input_file_path,
        output_file_path: paths.output_file_path,
        adapter_mode: "dry_run",
        safety_check_passed: !wrapperResult.blocked,
        data: output,
        reason: wrapperResult.reason,
        errorMessage: output.error_message ?? undefined
      };
      return lastCliDryRunResult;
    } catch (error) {
      lastSafetyCheck = safetyCheckFromPayload(payload, false);
      lastCliDryRunResult = {
        status: "failed",
        ok: false,
        blocked: false,
        mock: true,
        input_file_path: paths.input_file_path,
        output_file_path: paths.output_file_path,
        adapter_mode: "dry_run",
        safety_check_passed: false,
        errorMessage: error instanceof Error ? error.message : String(error)
      };
      return lastCliDryRunResult;
    }
  },
  getLastCliDryRunResult: () => lastCliDryRunResult,
  getCliDryRunStatus: cliStatus,
  getLastCliDryRunFilePaths: () => ({
    input_file_path: lastCliDryRunResult?.input_file_path ?? null,
    output_file_path: lastCliDryRunResult?.output_file_path ?? null
  }),
  getLastSafetyCheck: () => lastSafetyCheck,
  executeExternalCommand: () => blocked("Blocked: CLI dry-run adapter never executes real external commands."),
  directHubSpotUpdate: () => blocked("Blocked: CLI dry-run adapter never updates HubSpot directly.")
};
