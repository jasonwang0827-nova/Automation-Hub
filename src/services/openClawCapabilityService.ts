import { mockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type { AutomationHubRepository } from "../repositories/types";
import type {
  OpenClawAgentWorkspaceStatus,
  OpenClawCliCapabilityStatus,
  OpenClawCliDetectionResult,
  OpenClawCliDetectionSafety,
  OpenClawCliOverallStatus,
  OpenClawWorkspaceStatus
} from "../types/openClawContract";
import { mutationFailed, mutationSuccess, type MutationResult } from "../types/mutation";

const COMMAND_NAME = "openclaw";
const AUTOMATION_HUB_WORKSPACE = "/Users/jason/Nova/Automation Hub";
const NOVA_WORKSPACE = "/Users/jason/Nova";
const NINA_WORKSPACE = "/Users/jason/Nina";

export const allowedOpenClawDetectionCommands = ["which openclaw", "openclaw --version", "openclaw version"] as const;

export const forbiddenOpenClawCommands = [
  "openclaw run",
  "openclaw task run",
  "openclaw channels login",
  "openclaw agents run",
  "openclaw send",
  "openclaw hubspot",
  "openclaw social"
] as const;

export interface SafeCommandOutput {
  stdout: string;
  stderr: string;
}

export type SafeCommandRunner = (command: string, args: string[]) => Promise<SafeCommandOutput>;

export interface OpenClawCapabilityServiceOptions {
  repository?: AutomationHubRepository;
  commandRunner?: SafeCommandRunner;
  workspacePaths?: {
    automationHub: string;
    nova: string;
    nina: string;
  };
}

export interface OpenClawCapabilityService {
  detectOpenClawCommand(): Promise<OpenClawCliCapabilityStatus>;
  detectOpenClawVersion(): Promise<OpenClawCliCapabilityStatus>;
  detectWorkspacePath(path: string): Promise<OpenClawWorkspaceStatus>;
  detectAgentWorkspace(agentName: string, workspacePath: string): Promise<OpenClawAgentWorkspaceStatus>;
  detectOpenClawCapabilities(): Promise<OpenClawCliDetectionResult>;
  auditOpenClawCapabilities(): Promise<MutationResult<OpenClawCliDetectionResult>>;
  detectOpenClawProfile(profileId: string): Promise<OpenClawCliDetectionResult>;
  auditOpenClawProfile(profileId: string): Promise<MutationResult<OpenClawCliDetectionResult>>;
  getLastProfileDetection(profileId: string): OpenClawCliDetectionResult | null;
  getOpenClawCapabilityStatus(): OpenClawCliDetectionResult | null;
  getLastOpenClawCapabilityAudit(): {
    audited_at: string | null;
    result: "success" | "blocked" | "failed" | "info" | "allowed" | null;
    reason?: string;
  };
}

function now(): string {
  return new Date().toISOString();
}

function emptyCliStatus(errorMessage: string | null = null): OpenClawCliCapabilityStatus {
  return {
    command_name: COMMAND_NAME,
    command_available: false,
    version_detected: false,
    version_output: null,
    detection_mode: "safe_detection_only",
    real_execution_enabled: false,
    safe_detection_only: true,
    detected_at: now(),
    error_message: errorMessage
  };
}

function buildSafety(): OpenClawCliDetectionSafety {
  return {
    real_execution_enabled: false,
    safe_detection_only: true,
    allowed_commands: [...allowedOpenClawDetectionCommands],
    forbidden_commands: [...forbiddenOpenClawCommands],
    forbidden_commands_blocked: true
  };
}

export function isAllowedOpenClawDetectionCommand(command: string, args: string[] = []): boolean {
  const normalized = [command, ...args].join(" ").trim().replace(/\s+/g, " ");
  return allowedOpenClawDetectionCommands.includes(normalized as (typeof allowedOpenClawDetectionCommands)[number]);
}

export function isForbiddenOpenClawDetectionCommand(command: string, args: string[] = []): boolean {
  const normalized = [command, ...args].join(" ").trim().replace(/\s+/g, " ").toLowerCase();
  return forbiddenOpenClawCommands.some((forbidden) => normalized.startsWith(forbidden));
}

async function defaultCommandRunner(command: string, args: string[]): Promise<SafeCommandOutput> {
  if (!isAllowedOpenClawDetectionCommand(command, args) || isForbiddenOpenClawDetectionCommand(command, args)) {
    throw new Error(`Blocked unsafe OpenClaw detection command: ${[command, ...args].join(" ")}`);
  }

  if (typeof window !== "undefined") {
    throw new Error("OpenClaw CLI detection requires a Node-safe runtime; browser UI remains inspection-only.");
  }

  const childProcessModule = "node:child_process";
  const utilModule = "node:util";
  const [{ execFile }, { promisify }] = await Promise.all([
    import(/* @vite-ignore */ childProcessModule) as Promise<typeof import("node:child_process")>,
    import(/* @vite-ignore */ utilModule) as Promise<typeof import("node:util")>
  ]);
  const execFileAsync = promisify(execFile);
  const result = await execFileAsync(command, args, { timeout: 2000 });
  return {
    stdout: String(result.stdout ?? ""),
    stderr: String(result.stderr ?? "")
  };
}

export function createOpenClawCapabilityService({
  repository = mockAutomationHubRepository,
  commandRunner = defaultCommandRunner,
  workspacePaths = {
    automationHub: AUTOMATION_HUB_WORKSPACE,
    nova: NOVA_WORKSPACE,
    nina: NINA_WORKSPACE
  }
}: OpenClawCapabilityServiceOptions = {}): OpenClawCapabilityService {
  let lastDetection: OpenClawCliDetectionResult | null = null;

  const detectOpenClawCommand = async (): Promise<OpenClawCliCapabilityStatus> => {
    try {
      const result = await commandRunner("which", [COMMAND_NAME]);
      const output = result.stdout.trim() || result.stderr.trim();
      return {
        ...emptyCliStatus(null),
        command_available: Boolean(output),
        version_output: output || null,
        error_message: output ? null : "openclaw command was not found."
      };
    } catch (error) {
      return emptyCliStatus(error instanceof Error ? error.message : String(error));
    }
  };

  const detectOpenClawVersion = async (): Promise<OpenClawCliCapabilityStatus> => {
    const commandStatus = await detectOpenClawCommand();
    if (!commandStatus.command_available) return commandStatus;

    for (const args of [["--version"], ["version"]]) {
      try {
        const result = await commandRunner(COMMAND_NAME, args);
        const output = result.stdout.trim() || result.stderr.trim();
        if (output) {
          return {
            ...commandStatus,
            version_detected: true,
            version_output: output,
            error_message: null
          };
        }
      } catch {
        // Try the next safe version command before reporting unavailable.
      }
    }

    return {
      ...commandStatus,
      version_detected: false,
      error_message: "openclaw command exists, but version output was not detected."
    };
  };

  const detectWorkspacePath = async (workspace_path: string): Promise<OpenClawWorkspaceStatus> => {
    try {
      if (typeof window !== "undefined") {
        return {
          workspace_path,
          exists: false,
          readable: false,
          is_directory: false,
          config_detected: false,
          notes: "Workspace path detection requires a Node-safe runtime; browser UI remains inspection-only."
        };
      }

      const fsModule = "node:fs/promises";
      const fs = (await import(/* @vite-ignore */ fsModule)) as typeof import("node:fs/promises");
      const stat = await fs.stat(workspace_path);
      let readable = false;
      try {
        await fs.access(workspace_path);
        readable = true;
      } catch {
        readable = false;
      }

      const configCandidates = ["openclaw.json", ".openclaw", "package.json"];
      const configResults = await Promise.all(
        configCandidates.map(async (candidate) => {
          try {
            await fs.stat(`${workspace_path}/${candidate}`);
            return true;
          } catch {
            return false;
          }
        })
      );

      return {
        workspace_path,
        exists: true,
        readable,
        is_directory: stat.isDirectory(),
        config_detected: configResults.some(Boolean),
        notes: stat.isDirectory() ? "workspace path detected" : "path exists but is not a directory"
      };
    } catch (error) {
      return {
        workspace_path,
        exists: false,
        readable: false,
        is_directory: false,
        config_detected: false,
        notes: error instanceof Error ? error.message : String(error)
      };
    }
  };

  const detectAgentWorkspace = async (agentName: string, workspacePath: string): Promise<OpenClawAgentWorkspaceStatus> => {
    const workspace = await detectWorkspacePath(workspacePath);
    const agent = repository.getAutomationAgents().find((item) => item.agent_name === agentName);
    const status = !workspace.exists ? "missing" : workspace.readable && workspace.is_directory ? "available" : "unreadable";
    return {
      agent_name: agentName,
      workspace_path: workspacePath,
      exists: workspace.exists,
      readable: workspace.readable,
      status,
      capabilities: agent?.capabilities ?? [],
      notes: workspace.notes
    };
  };

  const detectOpenClawCapabilities = async (): Promise<OpenClawCliDetectionResult> => {
    const detected_at = now();
    const [cli, automationHubWorkspace, novaWorkspace, ninaWorkspace, novaAgent, ninaAgent] = await Promise.all([
      detectOpenClawVersion(),
      detectWorkspacePath(workspacePaths.automationHub),
      detectWorkspacePath(workspacePaths.nova),
      detectWorkspacePath(workspacePaths.nina),
      detectAgentWorkspace("nova", workspacePaths.nova),
      detectAgentWorkspace("nina", workspacePaths.nina)
    ]);

    const workspaces = [automationHubWorkspace, novaWorkspace, ninaWorkspace];
    const allWorkspacesOk = workspaces.every((workspace) => workspace.exists && workspace.readable && workspace.is_directory);
    const agentsOk = [novaAgent, ninaAgent].every((agent) => agent.status === "available");
    let overall_status: OpenClawCliOverallStatus = "unavailable";
    if (cli.command_available && allWorkspacesOk && agentsOk) overall_status = "available";
    else if (cli.command_available || allWorkspacesOk || agentsOk) overall_status = "partial";
    if (cli.error_message && !cli.command_available && !workspaces.some((workspace) => workspace.exists)) overall_status = "failed";

    lastDetection = {
      cli,
      workspaces,
      agents: [novaAgent, ninaAgent],
      safety: buildSafety(),
      overall_status,
      detected_at
    };
    return lastDetection;
  };

  const detectOpenClawProfile = async (profileId: string): Promise<OpenClawCliDetectionResult> => {
    const profile = repository.getOpenClawEnvironmentProfile(profileId);
    if (!profile) throw new Error(`OpenClaw environment profile not found: ${profileId}`);
    const detected_at = now();
    const [cli, workspace, agentWorkspace] = await Promise.all([
      detectOpenClawVersion(),
      detectWorkspacePath(profile.workspace_path),
      profile.agent_name
        ? detectAgentWorkspace(profile.agent_name, profile.workspace_path)
        : Promise.resolve<OpenClawAgentWorkspaceStatus>({
            agent_name: "automation-hub",
            workspace_path: profile.workspace_path,
            exists: true,
            readable: true,
            status: "available",
            capabilities: [],
            notes: "Automation Hub local profile does not map to one OpenClaw agent."
          })
    ]);
    const workspaceOk = workspace.exists && workspace.readable && workspace.is_directory;
    let overall_status: OpenClawCliOverallStatus = "unavailable";
    if (cli.command_available && workspaceOk && agentWorkspace.status === "available") overall_status = "available";
    else if (cli.command_available || workspaceOk || agentWorkspace.status === "available") overall_status = "partial";
    if (cli.error_message && !cli.command_available && !workspace.exists) overall_status = "failed";

    return {
      cli,
      workspaces: [workspace],
      agents: [agentWorkspace],
      safety: buildSafety(),
      overall_status,
      detected_at
    };
  };

  const auditOpenClawCapabilities = async (): Promise<MutationResult<OpenClawCliDetectionResult>> => {
    const started = repository.addActivityTimelineItem({
      entity_type: "system",
      entity_id: "openclaw-cli-capability",
      entity_label: "OpenClaw CLI capability detection",
      event_type: "openclaw_cli_capability_detection_started",
      actor_type: "system",
      actor_id: "openclaw-capability-service",
      summary: "OpenClaw CLI 能力检测开始：仅检测环境，不执行任务。",
      action: "openclaw_cli_capability_detection_started",
      result: "info",
      metadata_json: {
        real_execution_enabled: false,
        safe_detection_only: true,
        allowed_commands: [...allowedOpenClawDetectionCommands]
      }
    });

    try {
      const result = await detectOpenClawCapabilities();
      const nova = result.agents.find((agent) => agent.agent_name === "nova");
      const nina = result.agents.find((agent) => agent.agent_name === "nina");
      repository.addActivityTimelineItem({
        entity_type: "system",
        entity_id: "openclaw-workspace-detection",
        entity_label: "OpenClaw workspace detection",
        event_type: "openclaw_workspace_detection_completed",
        actor_type: "system",
        actor_id: "openclaw-capability-service",
        summary: "OpenClaw workspace path detection completed.",
        action: "openclaw_workspace_detection_completed",
        result: "success",
        metadata_json: {
          nova_workspace_exists: nova?.exists ?? false,
          nina_workspace_exists: nina?.exists ?? false,
          real_execution_enabled: false,
          safe_detection_only: true
        }
      });
      const timelineResult = repository.addActivityTimelineItem({
        entity_type: "system",
        entity_id: "openclaw-cli-capability",
        entity_label: "OpenClaw CLI capability detection",
        event_type: "openclaw_cli_capability_detection_completed",
        actor_type: "system",
        actor_id: "openclaw-capability-service",
        summary: "OpenClaw CLI 能力检测完成：没有执行真实 OpenClaw task。",
        action: "openclaw_cli_capability_detection_completed",
        result: "success",
        metadata_json: {
          command_available: result.cli.command_available,
          version_detected: result.cli.version_detected,
          nova_workspace_exists: nova?.exists ?? false,
          nina_workspace_exists: nina?.exists ?? false,
          real_execution_enabled: false,
          safe_detection_only: true,
          started_timeline_id: started.entity?.id
        }
      });
      return mutationSuccess(result, timelineResult.entity);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      const failedResult: OpenClawCliDetectionResult = {
        cli: emptyCliStatus(reason),
        workspaces: [],
        agents: [],
        safety: buildSafety(),
        overall_status: "failed",
        detected_at: now()
      };
      lastDetection = failedResult;
      const timelineResult = repository.addActivityTimelineItem({
        entity_type: "system",
        entity_id: "openclaw-cli-capability",
        entity_label: "OpenClaw CLI capability detection",
        event_type: "openclaw_cli_capability_detection_failed",
        actor_type: "system",
        actor_id: "openclaw-capability-service",
        summary: reason,
        action: "openclaw_cli_capability_detection_failed",
        result: "failed",
        reason,
        metadata_json: {
          real_execution_enabled: false,
          safe_detection_only: true,
          started_timeline_id: started.entity?.id
        }
      });
      return mutationFailed(reason, { ...failedResult, timeline_id: timelineResult.entity?.id } as OpenClawCliDetectionResult);
    }
  };

  const auditOpenClawProfile = async (profileId: string): Promise<MutationResult<OpenClawCliDetectionResult>> => {
    const profile = repository.getOpenClawEnvironmentProfile(profileId);
    if (!profile) return mutationFailed(`OpenClaw environment profile not found: ${profileId}`);
    const started = repository.addActivityTimelineItem({
      entity_type: "system",
      entity_id: profile.id,
      entity_label: profile.profile_name,
      event_type: "openclaw_profile_detection_started",
      actor_type: "system",
      actor_id: "openclaw-capability-service",
      summary: `OpenClaw profile ${profile.profile_name} detection started. Safe detection only.`,
      action: "openclaw_profile_detection_started",
      result: "info",
      metadata_json: {
        profile_id: profile.id,
        profile_name: profile.profile_name,
        agent_name: profile.agent_name,
        workspace_path: profile.workspace_path,
        command_name: profile.command_name,
        real_execution_enabled: false,
        safe_detection_only: true
      }
    });

    try {
      const detection = await detectOpenClawProfile(profileId);
      const auditRecord = repository.recordOpenClawDetectionAudit(profileId, detection);
      const timeline = repository.addActivityTimelineItem({
        entity_type: "system",
        entity_id: profile.id,
        entity_label: profile.profile_name,
        event_type: "openclaw_profile_detection_completed",
        actor_type: "system",
        actor_id: "openclaw-capability-service",
        summary: `OpenClaw profile ${profile.profile_name} detection completed with ${detection.overall_status}.`,
        action: "openclaw_profile_detection_completed",
        result: "success",
        metadata_json: {
          profile_id: profile.id,
          profile_name: profile.profile_name,
          agent_name: profile.agent_name,
          workspace_path: profile.workspace_path,
          command_name: profile.command_name,
          detection_status: detection.overall_status,
          audit_record_id: auditRecord.entity?.id,
          started_timeline_id: started.entity?.id,
          real_execution_enabled: false,
          safe_detection_only: true
        }
      });
      return mutationSuccess(detection, timeline.entity);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      const timeline = repository.addActivityTimelineItem({
        entity_type: "system",
        entity_id: profile.id,
        entity_label: profile.profile_name,
        event_type: "openclaw_profile_detection_failed",
        actor_type: "system",
        actor_id: "openclaw-capability-service",
        summary: reason,
        action: "openclaw_profile_detection_failed",
        result: "failed",
        reason,
        metadata_json: {
          profile_id: profile.id,
          profile_name: profile.profile_name,
          agent_name: profile.agent_name,
          workspace_path: profile.workspace_path,
          command_name: profile.command_name,
          started_timeline_id: started.entity?.id,
          real_execution_enabled: false,
          safe_detection_only: true
        }
      });
      return mutationFailed(reason, { timeline_id: timeline.entity?.id } as unknown as OpenClawCliDetectionResult);
    }
  };

  const getLastProfileDetection = (profileId: string) => {
    const record = repository
      .getOpenClawDetectionAuditRecords()
      .filter((item) => item.profile_id === profileId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    return record?.detection_result ?? null;
  };

  const getLastOpenClawCapabilityAudit = () => {
    const actions = new Set([
      "openclaw_cli_capability_detection_started",
      "openclaw_cli_capability_detection_completed",
      "openclaw_cli_capability_detection_failed",
      "openclaw_workspace_detection_completed"
    ]);
    const audits = repository.getActivityTimelineItems({ entity_type: "system" }).filter((item) => actions.has(item.action ?? item.event_type));
    const latest = audits[audits.length - 1];
    return {
      audited_at: latest?.created_at ?? null,
      result: latest?.result ?? null,
      reason: latest?.reason
    };
  };

  return {
    detectOpenClawCommand,
    detectOpenClawVersion,
    detectWorkspacePath,
    detectAgentWorkspace,
    detectOpenClawCapabilities,
    auditOpenClawCapabilities,
    detectOpenClawProfile,
    auditOpenClawProfile,
    getLastProfileDetection,
    getOpenClawCapabilityStatus: () => lastDetection,
    getLastOpenClawCapabilityAudit
  };
}

export const openClawCapabilityService = createOpenClawCapabilityService();
