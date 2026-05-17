import { createOpenClawAdapter } from "../adapters/factory";
import type { OpenClawAdapter, OpenClawCliDryRunResult } from "../adapters/types";
import { featureFlags } from "../config/featureFlags";
import { mockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type { AutomationHubRepository } from "../repositories/types";
import type { AutomationTask } from "../types/domain";
import type { OpenClawEnvironmentProfile, OpenClawTaskPayload, OpenClawTaskResult } from "../types/openClawContract";
import { mutationBlocked, mutationFailed, mutationSuccess, type MutationResult } from "../types/mutation";
import type { OpenClawArtifactRegistryService } from "./openClawArtifactRegistryService";
import { createOpenClawArtifactRegistryService } from "./openClawArtifactRegistryService";
import type { OpenClawContractService } from "./openClawContractService";
import { createOpenClawContractService } from "./openClawContractService";

const DRY_RUN_DIR = "/Users/jason/Nova/Automation Hub/.openclaw-dry-run";

export interface ControlledDryRunSummary {
  task_id: string;
  profile_id: string | null;
  last_status: OpenClawTaskResult["status"] | "not_run";
  blocked_reason: string | null;
  error_message: string | null;
  artifact_count: number;
  latest_artifact_id: string | null;
  latest_input_file_path: string | null;
  latest_output_file_path: string | null;
}

export interface OpenClawControlledDryRunService {
  validateControlledDryRunPreflight(taskId: string, profileId: string): MutationResult<OpenClawTaskPayload>;
  writeControlledDryRunPayload(taskId: string, profileId: string): Promise<MutationResult<Record<string, unknown>>>;
  executeControlledDryRunWrapper(taskId: string, profileId: string): Promise<MutationResult<OpenClawTaskResult>>;
  persistControlledDryRunResult(taskId: string, profileId: string, result: OpenClawTaskResult): MutationResult<OpenClawTaskResult>;
  runControlledDryRun(taskId: string, profileId: string): Promise<MutationResult<OpenClawTaskResult>>;
  getControlledDryRunSummary(taskId: string): ControlledDryRunSummary;
}

export interface OpenClawControlledDryRunServiceOptions {
  repository?: AutomationHubRepository;
  openClawAdapter?: OpenClawAdapter;
  contractService?: OpenClawContractService;
  artifactRegistry?: OpenClawArtifactRegistryService;
}

function blockedArtifactPath(taskId: string, suffix: "input" | "result") {
  return `${DRY_RUN_DIR}/${taskId}-controlled-blocked.${suffix}.json`;
}

function getTask(repository: AutomationHubRepository, taskId: string): AutomationTask | undefined {
  return repository.getAutomationTasks().find((task) => task.id === taskId);
}

function getProfile(repository: AutomationHubRepository, profileId: string): OpenClawEnvironmentProfile | undefined {
  return repository.getOpenClawEnvironmentProfile(profileId);
}

function buildBlockedResult(payload: OpenClawTaskPayload | null, taskId: string, reason: string): OpenClawTaskResult {
  return {
    task_id: payload?.task_id ?? taskId,
    agent_name: payload?.agent_name ?? "unassigned",
    task_type: payload?.task_type ?? "email_analysis",
    status: "blocked",
    summary: reason,
    suggested_action: "Review controlled dry-run preflight before retrying.",
    generated_draft: null,
    extracted_entities: {},
    next_steps: ["human_review", "fix_preflight"],
    requires_human_approval: true,
    risk_level: payload?.risk_level ?? "high",
    blocked_reason: reason,
    error_message: null,
    result_json: { controlled_dry_run: true, blocked: true, reason, real_openclaw_executed: false },
    completed_at: new Date().toISOString()
  };
}

export function createOpenClawControlledDryRunService({
  repository = mockAutomationHubRepository,
  openClawAdapter = createOpenClawAdapter("dry_run"),
  artifactRegistry = createOpenClawArtifactRegistryService(repository),
  contractService = createOpenClawContractService(repository, "dry_run", openClawAdapter, artifactRegistry)
}: OpenClawControlledDryRunServiceOptions = {}): OpenClawControlledDryRunService {
  let lastCliResult: OpenClawCliDryRunResult | null = null;
  let lastPreflight: MutationResult<OpenClawTaskPayload> | null = null;

  const addTimeline = (
    action: string,
    taskId: string,
    profile: OpenClawEnvironmentProfile | undefined,
    payload: OpenClawTaskPayload | null,
    result: "success" | "blocked" | "failed" | "info",
    summary: string,
    extras: Record<string, unknown> = {}
  ) =>
    repository.addActivityTimelineItem({
      entity_type: "automation_task",
      entity_id: taskId,
      entity_label: `Controlled dry-run ${taskId}`,
      event_type: action,
      actor_type: "system",
      actor_id: "openclaw-controlled-dry-run-service",
      summary,
      action,
      result,
      reason: typeof extras.reason === "string" ? extras.reason : undefined,
      blockedBy: result === "blocked" ? "safety" : undefined,
      riskLevel: payload?.risk_level,
      requiresHumanApproval: payload?.human_approval_required,
      agent_name: payload?.agent_name ?? profile?.agent_name ?? undefined,
      task_id: taskId,
      metadata_json: {
        task_id: taskId,
        profile_id: profile?.id,
        profile_name: profile?.profile_name,
        agent_name: payload?.agent_name ?? profile?.agent_name,
        task_type: payload?.task_type,
        risk_level: payload?.risk_level,
        human_approval_required: payload?.human_approval_required,
        dry_run: true,
        real_execution_enabled: false,
        ...extras
      }
    });

  const registerArtifact = (
    profile: OpenClawEnvironmentProfile | undefined,
    dryRunResult: OpenClawTaskResult,
    cliResult?: OpenClawCliDryRunResult | null,
    source = "controlled_dry_run"
  ) =>
    artifactRegistry.registerDryRunArtifact({
      profile_id: profile?.id ?? null,
      task_id: dryRunResult.task_id,
      agent_name: dryRunResult.agent_name,
      task_type: dryRunResult.task_type,
      status: dryRunResult.status,
      input_file_path: cliResult?.input_file_path || blockedArtifactPath(dryRunResult.task_id, "input"),
      output_file_path: cliResult?.output_file_path || blockedArtifactPath(dryRunResult.task_id, "result"),
      safety_check_passed: dryRunResult.status === "dry_run" && (cliResult?.safety_check_passed ?? true),
      blocked_reason: dryRunResult.blocked_reason,
      error_message: dryRunResult.error_message,
      adapter_mode: "dry_run",
      dry_run: true,
      real_execution_enabled: false,
      metadata_json: {
        source,
        profile_id: profile?.id,
        controlled_dry_run: true,
        real_execution_enabled: false
      }
    });

  const validateControlledDryRunPreflight = (taskId: string, profileId: string): MutationResult<OpenClawTaskPayload> => {
    const task = getTask(repository, taskId);
    const profile = getProfile(repository, profileId);
    let payload: OpenClawTaskPayload | null = null;

    addTimeline(
      "openclaw_controlled_dry_run_preflight_started",
      taskId,
      profile,
      null,
      "info",
      `Controlled dry-run preflight started for ${taskId}.`
    );

    const block = (reason: string) => {
      const blockedResult = buildBlockedResult(payload, taskId, reason);
      const timeline = addTimeline("openclaw_controlled_dry_run_preflight_blocked", taskId, profile, payload, "blocked", reason, {
        reason,
        safety_check_passed: false
      });
      if (profile) {
        registerArtifact(profile, blockedResult, null, "controlled_preflight_blocked");
        repository.recordOpenClawDryRunAudit(profile.id, blockedResult, {
          input_file_path: blockedArtifactPath(taskId, "input"),
          output_file_path: blockedArtifactPath(taskId, "result")
        });
      }
      lastPreflight = mutationBlocked({ reason, blockedBy: "safety", requiresHumanApproval: true, riskLevel: "high", entity: payload ?? undefined, timelineItem: timeline.entity });
      return lastPreflight;
    };

    if (!task) return block(`Task not found: ${taskId}`);
    if (!profile) return block(`OpenClaw environment profile not found: ${profileId}`);
    try {
      payload = contractService.buildOpenClawTaskPayload(taskId);
      payload.metadata = {
        ...payload.metadata,
        profile_id: profile.id,
        profile_name: profile.profile_name,
        profile_workspace_path: profile.workspace_path,
        controlled_dry_run: true
      };
    } catch (error) {
      return block(error instanceof Error ? error.message : String(error));
    }
    if (profile.status !== "active") return block("OpenClaw profile is not active.");
    if (!profile.dry_run_enabled) return block("OpenClaw profile dry-run is disabled.");
    if (profile.real_execution_enabled !== false) return block("OpenClaw profile real execution must remain disabled.");
    if (featureFlags.enableRealOpenClawExecution !== false) return block("Real OpenClaw execution feature flag must remain disabled.");
    if (payload.safety.allow_send_email !== false) return block("Controlled dry-run blocked: allow_send_email must be false.");
    if (payload.safety.allow_hubspot_update !== false) return block("Controlled dry-run blocked: allow_hubspot_update must be false.");
    if (payload.safety.allow_external_command !== false) return block("Controlled dry-run blocked: allow_external_command must be false.");
    if (payload.safety.allow_auto_reply !== false) return block("Controlled dry-run blocked: allow_auto_reply must be false.");
    if (payload.safety.require_human_approval !== true) return block("Controlled dry-run blocked: require_human_approval must be true.");
    if (task.risk_level === "high") return block("High-risk task requires human approval and cannot run controlled dry-run automatically.");
    if (task.human_approval_required) return block("Human-approval-required task cannot run controlled dry-run automatically.");

    const timeline = addTimeline("openclaw_controlled_dry_run_preflight_passed", taskId, profile, payload, "success", `Controlled dry-run preflight passed for ${taskId}.`, {
      safety_check_passed: true
    });
    lastPreflight = mutationSuccess(payload, timeline.entity);
    return lastPreflight;
  };

  const writeControlledDryRunPayload = async (taskId: string, profileId: string): Promise<MutationResult<Record<string, unknown>>> => {
    const preflight = validateControlledDryRunPreflight(taskId, profileId);
    if (!preflight.allowed || !preflight.entity) return preflight as unknown as MutationResult<Record<string, unknown>>;
    const profile = getProfile(repository, profileId);
    const writeResult = await openClawAdapter.writeTaskPayloadFile(preflight.entity);
    if (!writeResult.ok || !writeResult.data) {
      const reason = writeResult.reason ?? writeResult.errorMessage ?? "Controlled dry-run payload write failed.";
      const timeline = addTimeline("openclaw_controlled_dry_run_failed", taskId, profile, preflight.entity, "failed", reason, { reason });
      return mutationFailed(reason, { timeline_id: timeline.entity?.id });
    }
    return mutationSuccess(
      {
        task_id: taskId,
        profile_id: profileId,
        input_file_path: writeResult.data.input_file_path,
        dry_run: true,
        real_execution_enabled: false
      },
      preflight.timelineItem
    );
  };

  const executeControlledDryRunWrapper = async (taskId: string, profileId: string): Promise<MutationResult<OpenClawTaskResult>> => {
    const preflight = lastPreflight?.allowed && lastPreflight.entity?.task_id === taskId ? lastPreflight : validateControlledDryRunPreflight(taskId, profileId);
    if (!preflight.allowed || !preflight.entity) return preflight as unknown as MutationResult<OpenClawTaskResult>;
    const profile = getProfile(repository, profileId);
    const timeline = addTimeline("openclaw_controlled_dry_run_started", taskId, profile, preflight.entity, "info", `Controlled dry-run wrapper started for ${taskId}.`);
    const cliResult = await openClawAdapter.runCliDryRunWrapper(preflight.entity);
    lastCliResult = cliResult;
    if (cliResult.data) {
      cliResult.data.result_json = {
        ...cliResult.data.result_json,
        controlled_dry_run: true,
        profile_id: profileId,
        input_file_path: cliResult.input_file_path,
        output_file_path: cliResult.output_file_path,
        real_openclaw_executed: false
      };
    }
    if (cliResult.ok && cliResult.data) {
      return mutationSuccess(cliResult.data, timeline.entity);
    }
    if (cliResult.blocked && cliResult.data) {
      const reason = cliResult.reason ?? cliResult.data.blocked_reason ?? "Controlled dry-run wrapper blocked.";
      const blockedTimeline = addTimeline("openclaw_controlled_dry_run_blocked", taskId, profile, preflight.entity, "blocked", reason, {
        reason,
        input_file_path: cliResult.input_file_path,
        output_file_path: cliResult.output_file_path,
        safety_check_passed: cliResult.safety_check_passed
      });
      return mutationBlocked({ reason, blockedBy: "safety", entity: cliResult.data, timelineItem: blockedTimeline.entity });
    }
    const reason = cliResult.errorMessage ?? "Controlled dry-run wrapper failed.";
    const failedResult = cliResult.data ?? buildBlockedResult(preflight.entity, taskId, reason);
    failedResult.status = "failed";
    failedResult.error_message = reason;
    const failedTimeline = addTimeline("openclaw_controlled_dry_run_failed", taskId, profile, preflight.entity, "failed", reason, {
      reason,
      input_file_path: cliResult.input_file_path,
      output_file_path: cliResult.output_file_path,
      safety_check_passed: cliResult.safety_check_passed
    });
    return mutationFailed(reason, { ...failedResult, timeline_id: failedTimeline.entity?.id } as OpenClawTaskResult);
  };

  const persistControlledDryRunResult = (taskId: string, profileId: string, result: OpenClawTaskResult): MutationResult<OpenClawTaskResult> => {
    const profile = getProfile(repository, profileId);
    if (result.status === "failed") {
      repository.markTaskFailed(taskId, result.error_message ?? "Controlled dry-run failed.");
    } else if (result.status === "dry_run") {
      const task = getTask(repository, taskId);
      if (task?.task_status === "pending") {
        const agent = repository.getAutomationAgents().find((item) => item.agent_name === result.agent_name);
        if (agent) repository.assignTaskToAgent(taskId, agent.id);
      }
      if (getTask(repository, taskId)?.task_status === "assigned") repository.markTaskRunning(taskId);
      repository.markTaskCompleted(taskId, result as unknown as Record<string, unknown>);
    }
    registerArtifact(profile, result, lastCliResult, "controlled_dry_run");
    if (profile) {
      repository.recordOpenClawDryRunAudit(profile.id, result, {
        input_file_path: lastCliResult?.input_file_path ?? null,
        output_file_path: lastCliResult?.output_file_path ?? null
      });
    }
    const timeline = addTimeline(
      "openclaw_controlled_dry_run_result_persisted",
      taskId,
      profile,
      null,
      result.status === "failed" ? "failed" : "success",
      `Controlled dry-run result persisted for ${taskId}.`,
      {
        input_file_path: lastCliResult?.input_file_path,
        output_file_path: lastCliResult?.output_file_path,
        safety_check_passed: lastCliResult?.safety_check_passed ?? result.status === "dry_run"
      }
    );
    return mutationSuccess(result, timeline.entity);
  };

  const runControlledDryRun = async (taskId: string, profileId: string): Promise<MutationResult<OpenClawTaskResult>> => {
    const preflight = validateControlledDryRunPreflight(taskId, profileId);
    if (!preflight.allowed || !preflight.entity) return preflight as unknown as MutationResult<OpenClawTaskResult>;
    const writeResult = await openClawAdapter.writeTaskPayloadFile(preflight.entity);
    if (!writeResult.ok) {
      const reason = writeResult.reason ?? writeResult.errorMessage ?? "Controlled dry-run payload write failed.";
      const profile = getProfile(repository, profileId);
      const failedResult = buildBlockedResult(preflight.entity, taskId, reason);
      failedResult.status = "failed";
      failedResult.error_message = reason;
      registerArtifact(profile, failedResult, null, "controlled_payload_write_failed");
      if (profile) repository.recordOpenClawDryRunAudit(profile.id, failedResult);
      repository.markTaskFailed(taskId, reason);
      const timeline = addTimeline("openclaw_controlled_dry_run_failed", taskId, profile, preflight.entity, "failed", reason, { reason });
      return mutationFailed(reason, { ...failedResult, timeline_id: timeline.entity?.id } as OpenClawTaskResult);
    }
    const wrapper = await executeControlledDryRunWrapper(taskId, profileId);
    if (!wrapper.allowed || !wrapper.entity) {
      if (wrapper.status === "failed" && wrapper.entity) {
        persistControlledDryRunResult(taskId, profileId, wrapper.entity);
      }
      return wrapper;
    }
    const persisted = persistControlledDryRunResult(taskId, profileId, wrapper.entity);
    const profile = getProfile(repository, profileId);
    const completedTimeline = addTimeline("openclaw_controlled_dry_run_completed", taskId, profile, preflight.entity, "success", `Controlled dry-run completed for ${taskId}.`, {
      input_file_path: lastCliResult?.input_file_path,
      output_file_path: lastCliResult?.output_file_path,
      safety_check_passed: lastCliResult?.safety_check_passed
    });
    return mutationSuccess(persisted.entity ?? wrapper.entity, completedTimeline.entity);
  };

  const getControlledDryRunSummary = (taskId: string): ControlledDryRunSummary => {
    const task = getTask(repository, taskId);
    const artifacts = artifactRegistry.getDryRunArtifacts().filter((artifact) => artifact.task_id === taskId);
    const latest = artifacts[0];
    const result = task?.result_json as Partial<OpenClawTaskResult> | null | undefined;
    return {
      task_id: taskId,
      profile_id: latest?.profile_id ?? (typeof result?.result_json?.profile_id === "string" ? result.result_json.profile_id : null),
      last_status: (result?.status as OpenClawTaskResult["status"] | undefined) ?? (latest?.status === "pending" ? "not_run" : latest?.status) ?? "not_run",
      blocked_reason: (result?.blocked_reason as string | null | undefined) ?? latest?.blocked_reason ?? null,
      error_message: task?.error_message ?? (result?.error_message as string | null | undefined) ?? latest?.error_message ?? null,
      artifact_count: artifacts.length,
      latest_artifact_id: latest?.id ?? null,
      latest_input_file_path: latest?.input_file_path ?? null,
      latest_output_file_path: latest?.output_file_path ?? null
    };
  };

  return {
    validateControlledDryRunPreflight,
    writeControlledDryRunPayload,
    executeControlledDryRunWrapper,
    persistControlledDryRunResult,
    runControlledDryRun,
    getControlledDryRunSummary
  };
}

export const openClawControlledDryRunService = createOpenClawControlledDryRunService();
