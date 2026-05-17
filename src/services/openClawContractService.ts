import { DEFAULT_ENVIRONMENT_MODE, type EnvironmentMode } from "../config/environment";
import { featureFlags } from "../config/featureFlags";
import { mockOpenClawAdapter } from "../adapters/mockOpenClawAdapter";
import { mockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type { AutomationHubRepository } from "../repositories/types";
import type { AutomationAgent, AutomationTask } from "../types/domain";
import type { OpenClawTaskPayload, OpenClawTaskResult } from "../types/openClawContract";
import { mutationBlocked, mutationFailed, mutationSuccess, type MutationResult } from "../types/mutation";
import type { OpenClawAdapter } from "../adapters/types";
import { sensitiveRiskTerms } from "../utils/sensitiveRiskTerms";
import type { OpenClawArtifactRegistryService } from "./openClawArtifactRegistryService";

export interface OpenClawContractService {
  buildOpenClawTaskPayload(taskId: string): OpenClawTaskPayload;
  validateOpenClawTaskPayload(payload: Partial<OpenClawTaskPayload>): boolean;
  validateOpenClawTaskResult(result: Partial<OpenClawTaskResult>): boolean;
  buildBlockedOpenClawResult(taskId: string, reason: string): OpenClawTaskResult;
  buildDryRunOpenClawResult(taskId: string): OpenClawTaskResult;
  getOpenClawTaskPreview(taskId: string): OpenClawTaskPreview;
  getOpenClawDryRunPreview(taskId: string): OpenClawTaskResult;
  validateTaskPayloadPreview(taskId: string): boolean;
  auditOpenClawTaskPreview(taskId: string): MutationResult<OpenClawTaskPreview>;
  auditOpenClawDryRunPreview(taskId: string): MutationResult<OpenClawTaskResult>;
  writeOpenClawCliDryRunPayload(taskId: string): Promise<MutationResult<Record<string, unknown>>>;
  runOpenClawCliDryRunWrapper(taskId: string): Promise<MutationResult<Record<string, unknown>>>;
}

export interface OpenClawTaskPreview {
  payload: OpenClawTaskPayload;
  payloadValidation: boolean;
  dryRunResult: OpenClawTaskResult;
  safetySummary: {
    high_risk: boolean;
    human_approval_required: boolean;
    auto_execute_allowed: boolean;
    real_execution_disabled: boolean;
    hubspot_direct_update_blocked: boolean;
    external_command_blocked: boolean;
    email_send_disabled: boolean;
    hubspot_write_disabled: boolean;
    adapter_mode: EnvironmentMode;
    dry_run_supported: boolean;
    dry_run_placeholder: boolean;
  };
}

function now(): string {
  return new Date().toISOString();
}

function pickPublicRecord<T extends Record<string, unknown>>(record: T | undefined): Record<string, unknown> | undefined {
  return record ? { ...record } : undefined;
}

function findTask(repository: AutomationHubRepository, taskId: string): AutomationTask {
  const task = repository.getAutomationTasks().find((item) => item.id === taskId);
  if (!task) throw new Error(`Task not found: ${taskId}`);
  return task;
}

function findAgent(repository: AutomationHubRepository, task: AutomationTask): AutomationAgent | undefined {
  if (task.assigned_agent_id) {
    return repository.getAutomationAgents().find((agent) => agent.id === task.assigned_agent_id);
  }
  return (
    repository.getAutomationAgents().find((agent) => agent.status === "online" && agent.capabilities.includes(task.task_type)) ??
    repository.getAutomationAgents().find((agent) => agent.status === "online")
  );
}

function findProfileForAgent(repository: AutomationHubRepository, agent: AutomationAgent | undefined) {
  const profiles = repository.getActiveOpenClawEnvironmentProfiles();
  return (
    profiles.find((profile) => agent && profile.agent_name === agent.agent_name) ??
    profiles.find((profile) => profile.profile_name === "Automation Hub Local") ??
    profiles[0]
  );
}

export function createOpenClawContractService(
  repository: AutomationHubRepository = mockAutomationHubRepository,
  environmentMode: EnvironmentMode = DEFAULT_ENVIRONMENT_MODE,
  openClawAdapter: OpenClawAdapter = mockOpenClawAdapter,
  artifactRegistry?: OpenClawArtifactRegistryService
): OpenClawContractService {
  const buildOpenClawTaskPayload = (taskId: string): OpenClawTaskPayload => {
    const task = findTask(repository, taskId);
    const agent = findAgent(repository, task);
    if (!agent) throw new Error(`No agent available for task: ${taskId}`);
    const profile = findProfileForAgent(repository, agent);

    const lead = repository.getLeads().find((item) => item.id === task.lead_id);
    const customer = repository.getCustomers().find((item) => item.id === task.customer_id);
    const emailMessage = repository.getEmailMessages().find((item) => item.id === task.email_message_id);
    const policy = repository.getAgentRoutingPolicies().find((item) => item.task_type === task.task_type && item.status === "active");
    const businessUnitId = lead?.business_unit_id ?? customer?.business_unit_id ?? emailMessage?.business_unit_id ?? agent.business_unit_id;
    const clientId = lead?.client_id ?? customer?.client_id ?? emailMessage?.client_id ?? agent.client_id;
    const humanApprovalRequired = task.human_approval_required || task.risk_level === "high";

    return {
      task_id: task.id,
      task_type: task.task_type,
      agent_name: agent.agent_name,
      business_unit_id: businessUnitId,
      client_id: clientId,
      priority: task.priority,
      risk_level: task.risk_level,
      human_approval_required: humanApprovalRequired,
      source_type: task.source_type,
      source_account_id: task.source_account_id,
      target: {
        lead_id: task.lead_id,
        customer_id: task.customer_id,
        email_message_id: task.email_message_id
      },
      context: {
        lead: pickPublicRecord(lead as unknown as Record<string, unknown> | undefined),
        customer: pickPublicRecord(customer as unknown as Record<string, unknown> | undefined),
        email_message: pickPublicRecord(emailMessage as unknown as Record<string, unknown> | undefined),
        routing_policy: pickPublicRecord(policy as unknown as Record<string, unknown> | undefined),
        agent: pickPublicRecord(agent as unknown as Record<string, unknown>)
      },
      instructions: [
        {
          objective: String(task.payload_json.instruction ?? `Process ${task.task_type} in mock mode.`),
          allowed_actions: ["analyze", "summarize", "extract_entities", "suggest_next_steps", "write_result_to_automation_hub"],
          prohibited_actions: ["send_email", "send_social_message", "write_hubspot_directly", "execute_external_command"],
          expected_output: "Return OpenClawTaskResult JSON only."
        }
      ],
      safety: {
        environment_mode: environmentMode,
        no_real_external_calls: true,
        no_email_send: true,
        no_direct_hubspot_update: true,
        no_external_command: true,
        allow_send_email: false,
        allow_hubspot_update: false,
        allow_external_command: false,
        allow_auto_reply: false,
        require_human_approval: true,
        human_approval_required: humanApprovalRequired,
        risk_level: task.risk_level,
        blocked_terms: [...sensitiveRiskTerms]
      },
      metadata: {
        mock: true,
        assigned_agent_id: agent.id,
        original_task_status: task.task_status,
        profile_id: profile?.id,
        profile_name: profile?.profile_name,
        profile_workspace_path: profile?.workspace_path,
        profile_adapter_mode: profile?.adapter_mode
      },
      created_at: now()
    };
  };

  const validateOpenClawTaskPayload = (payload: Partial<OpenClawTaskPayload>) =>
    Boolean(
      payload.task_id &&
        payload.task_type &&
        payload.agent_name &&
        payload.safety &&
        payload.safety.no_real_external_calls &&
        payload.safety.no_email_send &&
        payload.safety.no_direct_hubspot_update
    );

  const validateOpenClawTaskResult = (result: Partial<OpenClawTaskResult>) =>
    Boolean(result.task_id && result.agent_name && result.task_type && result.status && result.summary && result.completed_at);

  const buildBlockedOpenClawResult = (taskId: string, reason: string): OpenClawTaskResult => {
    const payload = buildOpenClawTaskPayload(taskId);
    return {
      task_id: payload.task_id,
      agent_name: payload.agent_name,
      task_type: payload.task_type,
      status: "blocked",
      summary: reason,
      suggested_action: "Return to human review inside Automation Hub.",
      generated_draft: null,
      extracted_entities: {},
      next_steps: ["human_review"],
      requires_human_approval: true,
      risk_level: payload.risk_level,
      blocked_reason: reason,
      error_message: null,
      result_json: { mock: true, blocked: true, reason },
      completed_at: now()
    };
  };

  const buildDryRunOpenClawResult = (taskId: string): OpenClawTaskResult => {
    const payload = buildOpenClawTaskPayload(taskId);
    const adapterResult = openClawAdapter.executeTaskDryRun(payload);
    if (adapterResult.data) return adapterResult.data;

    return {
      task_id: payload.task_id,
      agent_name: payload.agent_name,
      task_type: payload.task_type,
      status: "dry_run",
      summary: `Dry-run OpenClaw task ${payload.task_type} prepared without external execution.`,
      suggested_action: "Review dry-run output before enabling any future real adapter.",
      generated_draft: null,
      extracted_entities: {},
      next_steps: ["review_dry_run_result"],
      requires_human_approval: payload.human_approval_required,
      risk_level: payload.risk_level,
      blocked_reason: null,
      error_message: null,
      result_json: { mock: true, dry_run: true },
      completed_at: now()
    };
  };

  const getOpenClawTaskPreview = (taskId: string): OpenClawTaskPreview => {
    const payload = buildOpenClawTaskPayload(taskId);
    const payloadValidation = validateOpenClawTaskPayload(payload);
    const dryRunResult = buildDryRunOpenClawResult(taskId);
    const boundaryStatus = openClawAdapter.getDryRunBoundaryStatus();
    return {
      payload,
      payloadValidation,
      dryRunResult,
      safetySummary: {
        high_risk: payload.risk_level === "high",
        human_approval_required: payload.human_approval_required,
        auto_execute_allowed: payload.risk_level !== "high" && !payload.human_approval_required,
        real_execution_disabled: payload.safety.no_real_external_calls,
        hubspot_direct_update_blocked: payload.safety.no_direct_hubspot_update,
        external_command_blocked: payload.safety.no_external_command,
        email_send_disabled: !featureFlags.enableRealEmailSend && !boundaryStatus.email_send_enabled,
        hubspot_write_disabled: !featureFlags.enableRealHubSpotSync && !boundaryStatus.hubspot_write_enabled,
        adapter_mode: openClawAdapter.getOpenClawAdapterMode(),
        dry_run_supported: boundaryStatus.dry_run_supported,
        dry_run_placeholder: boundaryStatus.dry_run_placeholder
      }
    };
  };

  const getOpenClawDryRunPreview = (taskId: string) => buildDryRunOpenClawResult(taskId);

  const validateTaskPayloadPreview = (taskId: string) => validateOpenClawTaskPayload(buildOpenClawTaskPayload(taskId));

  const auditOpenClawTaskPreview = (taskId: string): MutationResult<OpenClawTaskPreview> => {
    const preview = getOpenClawTaskPreview(taskId);
    const boundaryStatus = openClawAdapter.getDryRunBoundaryStatus();
    const reason = preview.payloadValidation ? undefined : "OpenClaw task payload validation failed.";
    const timelineResult = repository.addActivityTimelineItem({
      entity_type: "automation_task",
      entity_id: taskId,
      entity_label: `OpenClaw preview ${taskId}`,
      event_type: "openclaw_task_preview",
      actor_type: "user",
      actor_id: "mock-user",
      summary: reason ?? `OpenClaw task preview generated for ${taskId}.`,
      action: "openclaw_task_preview",
      result: preview.payloadValidation ? "success" : "blocked",
      reason,
      blockedBy: preview.payloadValidation ? undefined : "lifecycle",
      riskLevel: preview.payload.risk_level,
      requiresHumanApproval: preview.payload.human_approval_required,
      agent_name: preview.payload.agent_name,
      task_id: taskId,
      metadata_json: {
        adapter_mode: boundaryStatus.adapter_mode,
        task_id: taskId,
        agent_name: preview.payload.agent_name,
        task_type: preview.payload.task_type,
        risk_level: preview.payload.risk_level,
        human_approval_required: preview.payload.human_approval_required,
        dry_run: true,
        real_execution_enabled: boundaryStatus.real_execution_enabled,
        email_send_enabled: boundaryStatus.email_send_enabled,
        hubspot_write_enabled: boundaryStatus.hubspot_write_enabled
      }
    });

    if (!preview.payloadValidation) {
      return mutationBlocked({
        reason: reason ?? "OpenClaw task payload validation failed.",
        blockedBy: "lifecycle",
        entity: preview,
        timelineItem: timelineResult.entity
      });
    }

    return mutationSuccess(preview, timelineResult.entity);
  };

  const auditOpenClawDryRunPreview = (taskId: string): MutationResult<OpenClawTaskResult> => {
    const payload = buildOpenClawTaskPayload(taskId);
    const boundaryCheck = openClawAdapter.validateDryRunCapability();
    const dryRunResult = getOpenClawDryRunPreview(taskId);
    const boundaryStatus = openClawAdapter.getDryRunBoundaryStatus();
    const reason = boundaryCheck.ok ? undefined : boundaryCheck.reason ?? "OpenClaw dry-run boundary check failed.";
    const timelineResult = repository.addActivityTimelineItem({
      entity_type: "automation_task",
      entity_id: taskId,
      entity_label: `OpenClaw dry-run ${taskId}`,
      event_type: "openclaw_dry_run_preview",
      actor_type: "user",
      actor_id: "mock-user",
      summary: reason ?? `OpenClaw dry-run preview generated for ${taskId}.`,
      action: "openclaw_dry_run_preview",
      result: boundaryCheck.ok ? "success" : "blocked",
      reason,
      blockedBy: boundaryCheck.ok ? undefined : "mock_boundary",
      riskLevel: payload.risk_level,
      requiresHumanApproval: payload.human_approval_required,
      agent_name: payload.agent_name,
      task_id: taskId,
      metadata_json: {
        adapter_mode: boundaryStatus.adapter_mode,
        task_id: taskId,
        agent_name: payload.agent_name,
        task_type: payload.task_type,
        risk_level: payload.risk_level,
        human_approval_required: payload.human_approval_required,
        dry_run: true,
        real_execution_enabled: boundaryStatus.real_execution_enabled,
        email_send_enabled: boundaryStatus.email_send_enabled,
        hubspot_write_enabled: boundaryStatus.hubspot_write_enabled
      }
    });

    if (!boundaryCheck.ok) {
      return mutationBlocked({
        reason: reason ?? "OpenClaw dry-run boundary check failed.",
        blockedBy: "mock_boundary",
        entity: dryRunResult,
        timelineItem: timelineResult.entity
      });
    }

    return mutationSuccess(dryRunResult, timelineResult.entity);
  };

  const writeOpenClawCliDryRunPayload = async (taskId: string): Promise<MutationResult<Record<string, unknown>>> => {
    const payload = buildOpenClawTaskPayload(taskId);
    const writeResult = await openClawAdapter.writeTaskPayloadFile(payload);
    const reason = writeResult.reason ?? writeResult.errorMessage;
    const timelineResult = repository.addActivityTimelineItem({
      entity_type: "automation_task",
      entity_id: taskId,
      entity_label: `OpenClaw CLI dry-run payload ${taskId}`,
      event_type: writeResult.ok ? "openclaw_cli_dry_run_payload_written" : "openclaw_cli_dry_run_failed",
      actor_type: "user",
      actor_id: "mock-user",
      summary: writeResult.ok ? `OpenClaw CLI dry-run payload written for ${taskId}.` : reason ?? "OpenClaw CLI dry-run payload write failed.",
      action: writeResult.ok ? "openclaw_cli_dry_run_payload_written" : "openclaw_cli_dry_run_failed",
      result: writeResult.ok ? "success" : writeResult.blocked ? "blocked" : "failed",
      reason,
      blockedBy: writeResult.blocked ? "mock_boundary" : undefined,
      riskLevel: payload.risk_level,
      requiresHumanApproval: payload.human_approval_required,
      agent_name: payload.agent_name,
      task_id: taskId,
      metadata_json: {
        task_id: taskId,
        agent_name: payload.agent_name,
        task_type: payload.task_type,
        input_file_path: writeResult.data?.input_file_path,
        output_file_path: null,
        adapter_mode: openClawAdapter.getOpenClawAdapterMode(),
        dry_run: true,
        real_execution_enabled: false
      }
    });
    const entity = {
      task_id: taskId,
      agent_name: payload.agent_name,
      task_type: payload.task_type,
      input_file_path: writeResult.data?.input_file_path ?? "",
      output_file_path: "",
      adapter_mode: openClawAdapter.getOpenClawAdapterMode(),
      dry_run: true,
      safety_check_passed: writeResult.ok
    };
    if (writeResult.ok && writeResult.data?.input_file_path) {
      artifactRegistry?.registerDryRunArtifact({
        profile_id: typeof payload.metadata.profile_id === "string" ? payload.metadata.profile_id : null,
        task_id: taskId,
        agent_name: payload.agent_name,
        task_type: payload.task_type,
        status: "pending",
        input_file_path: writeResult.data.input_file_path,
        output_file_path: null,
        safety_check_passed: true,
        blocked_reason: null,
        error_message: null,
        adapter_mode: openClawAdapter.getOpenClawAdapterMode(),
        dry_run: true,
        real_execution_enabled: false,
        metadata_json: { source: "payload_write" }
      });
    }

    if (writeResult.ok) return mutationSuccess(entity, timelineResult.entity);
    if (writeResult.blocked) {
      return mutationBlocked({
        reason: reason ?? "OpenClaw CLI dry-run payload write blocked.",
        blockedBy: "mock_boundary",
        entity,
        timelineItem: timelineResult.entity
      });
    }
    return mutationFailed(reason ?? "OpenClaw CLI dry-run payload write failed.", entity);
  };

  const runOpenClawCliDryRunWrapper = async (taskId: string): Promise<MutationResult<Record<string, unknown>>> => {
    const payload = buildOpenClawTaskPayload(taskId);
    const startTimeline = repository.addActivityTimelineItem({
      entity_type: "automation_task",
      entity_id: taskId,
      entity_label: `OpenClaw CLI dry-run started ${taskId}`,
      event_type: "openclaw_cli_dry_run_started",
      actor_type: "user",
      actor_id: "mock-user",
      summary: `OpenClaw CLI dry-run wrapper started for ${taskId}.`,
      action: "openclaw_cli_dry_run_started",
      result: "info",
      riskLevel: payload.risk_level,
      requiresHumanApproval: payload.human_approval_required,
      agent_name: payload.agent_name,
      task_id: taskId,
      metadata_json: {
        task_id: taskId,
        agent_name: payload.agent_name,
        task_type: payload.task_type,
        adapter_mode: openClawAdapter.getOpenClawAdapterMode(),
        dry_run: true,
        real_execution_enabled: false
      }
    });
    const cliResult = await openClawAdapter.runCliDryRunWrapper(payload);
    const action =
      cliResult.status === "dry_run"
        ? "openclaw_cli_dry_run_completed"
        : cliResult.status === "blocked"
          ? "openclaw_cli_dry_run_blocked"
          : "openclaw_cli_dry_run_failed";
    const reason = cliResult.reason ?? cliResult.errorMessage ?? cliResult.data?.blocked_reason ?? undefined;
    const timelineResult = repository.addActivityTimelineItem({
      entity_type: "automation_task",
      entity_id: taskId,
      entity_label: `OpenClaw CLI dry-run ${taskId}`,
      event_type: action,
      actor_type: "user",
      actor_id: "mock-user",
      summary: cliResult.ok ? `OpenClaw CLI dry-run completed for ${taskId}.` : reason ?? "OpenClaw CLI dry-run did not complete.",
      action,
      result: cliResult.ok ? "success" : cliResult.blocked ? "blocked" : "failed",
      reason,
      blockedBy: cliResult.blocked ? "mock_boundary" : undefined,
      riskLevel: payload.risk_level,
      requiresHumanApproval: payload.human_approval_required,
      agent_name: payload.agent_name,
      task_id: taskId,
      metadata_json: {
        task_id: taskId,
        agent_name: payload.agent_name,
        task_type: payload.task_type,
        input_file_path: cliResult.input_file_path,
        output_file_path: cliResult.output_file_path,
        adapter_mode: cliResult.adapter_mode,
        dry_run: true,
        real_execution_enabled: false,
        email_send_enabled: false,
        hubspot_write_enabled: false,
        safety_check_passed: cliResult.safety_check_passed,
        start_timeline_id: startTimeline.entity?.id
      }
    });
    const entity = {
      task_id: taskId,
      agent_name: payload.agent_name,
      task_type: payload.task_type,
      input_file_path: cliResult.input_file_path,
      output_file_path: cliResult.output_file_path,
      adapter_mode: cliResult.adapter_mode,
      dry_run: true,
      dry_run_status: cliResult.data?.status ?? cliResult.status,
      safety_check_passed: cliResult.safety_check_passed,
      result: cliResult.data
    };
    artifactRegistry?.registerDryRunArtifact({
      profile_id: typeof payload.metadata.profile_id === "string" ? payload.metadata.profile_id : null,
      task_id: taskId,
      agent_name: payload.agent_name,
      task_type: payload.task_type,
      status: cliResult.data?.status ?? (cliResult.status === "failed" ? "failed" : "blocked"),
      input_file_path: cliResult.input_file_path,
      output_file_path: cliResult.output_file_path,
      safety_check_passed: cliResult.safety_check_passed,
      blocked_reason: cliResult.reason ?? cliResult.data?.blocked_reason ?? null,
      error_message: cliResult.errorMessage ?? cliResult.data?.error_message ?? null,
      adapter_mode: cliResult.adapter_mode,
      dry_run: true,
      real_execution_enabled: false,
      metadata_json: { source: "wrapper_run", dry_run_status: cliResult.data?.status ?? cliResult.status }
    });
    const profileId = typeof payload.metadata.profile_id === "string" ? payload.metadata.profile_id : null;
    if (profileId && cliResult.data) {
      repository.recordOpenClawDryRunAudit(profileId, cliResult.data, {
        input_file_path: cliResult.input_file_path,
        output_file_path: cliResult.output_file_path
      });
    }

    if (cliResult.ok) return mutationSuccess(entity, timelineResult.entity);
    if (cliResult.blocked) {
      return mutationBlocked({
        reason: reason ?? "OpenClaw CLI dry-run blocked.",
        blockedBy: "mock_boundary",
        entity,
        timelineItem: timelineResult.entity
      });
    }
    return mutationFailed(reason ?? "OpenClaw CLI dry-run failed.", entity);
  };

  return {
    buildOpenClawTaskPayload,
    validateOpenClawTaskPayload,
    validateOpenClawTaskResult,
    buildBlockedOpenClawResult,
    buildDryRunOpenClawResult,
    getOpenClawTaskPreview,
    getOpenClawDryRunPreview,
    validateTaskPayloadPreview,
    auditOpenClawTaskPreview,
    auditOpenClawDryRunPreview,
    writeOpenClawCliDryRunPayload,
    runOpenClawCliDryRunWrapper
  };
}

export const openClawContractService = createOpenClawContractService();
