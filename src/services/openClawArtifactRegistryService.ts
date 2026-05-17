import type { AutomationHubRepository } from "../repositories/types";
import { mockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type {
  OpenClawDryRunArtifact,
  OpenClawDryRunArtifactRegistry,
  OpenClawDryRunCleanupResult
} from "../types/openClawContract";
import { mutationBlocked, mutationFailed, mutationSuccess, type MutationResult } from "../types/mutation";

const DEFAULT_MAX_ITEMS = 20;
const DRY_RUN_DIR = "/Users/jason/Nova/Automation Hub/.openclaw-dry-run";

export interface CleanupOptions {
  max_items?: number;
  older_than_days?: number;
}

export interface OpenClawArtifactRegistryService {
  registerDryRunArtifact(payload: Omit<OpenClawDryRunArtifact, "id" | "created_at"> & Partial<Pick<OpenClawDryRunArtifact, "id" | "created_at">>): MutationResult<OpenClawDryRunArtifact>;
  getDryRunArtifacts(): OpenClawDryRunArtifact[];
  getRecentDryRunArtifacts(limit?: number): OpenClawDryRunArtifact[];
  getDryRunArtifactByTaskId(taskId: string): OpenClawDryRunArtifact | undefined;
  cleanupOldDryRunArtifacts(options?: CleanupOptions): Promise<MutationResult<OpenClawDryRunCleanupResult>>;
  getArtifactRegistrySummary(): OpenClawDryRunArtifactRegistry;
}

function now(): string {
  return new Date().toISOString();
}

function makeId(): string {
  return `artifact-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function isAllowedDryRunPath(path: string | null | undefined): path is string {
  return Boolean(path && path.startsWith(`${DRY_RUN_DIR}/`) && (path.endsWith(".input.json") || path.endsWith(".result.json")));
}

export function createOpenClawArtifactRegistryService(
  repository: AutomationHubRepository = mockAutomationHubRepository
): OpenClawArtifactRegistryService {
  const artifacts: OpenClawDryRunArtifact[] = [];

  const registerDryRunArtifact: OpenClawArtifactRegistryService["registerDryRunArtifact"] = (payload) => {
    const artifact: OpenClawDryRunArtifact = {
      id: payload.id ?? makeId(),
      created_at: payload.created_at ?? now(),
      profile_id: payload.profile_id ?? null,
      task_id: payload.task_id,
      agent_name: payload.agent_name,
      task_type: payload.task_type,
      status: payload.status,
      input_file_path: payload.input_file_path,
      output_file_path: payload.output_file_path,
      safety_check_passed: payload.safety_check_passed,
      blocked_reason: payload.blocked_reason,
      error_message: payload.error_message,
      adapter_mode: payload.adapter_mode,
      dry_run: true,
      real_execution_enabled: false,
      metadata_json: payload.metadata_json
    };
    artifacts.push(artifact);
    const timeline = repository.addActivityTimelineItem({
      entity_type: "automation_task",
      entity_id: artifact.task_id,
      event_type: "openclaw_dry_run_artifact_registered",
      actor_type: "system",
      actor_id: "openclaw-artifact-registry",
      summary: `Registered OpenClaw dry-run artifact for ${artifact.task_id}.`,
      action: "openclaw_dry_run_artifact_registered",
      result: "success",
      agent_name: artifact.agent_name,
      task_id: artifact.task_id,
      metadata_json: {
        artifact_id: artifact.id,
        profile_id: artifact.profile_id,
        task_id: artifact.task_id,
        input_file_path: artifact.input_file_path,
        output_file_path: artifact.output_file_path,
        dry_run: true,
        real_execution_enabled: false
      }
    });
    return mutationSuccess(artifact, timeline.entity);
  };

  const getDryRunArtifacts = () => [...artifacts].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const getRecentDryRunArtifacts = (limit = DEFAULT_MAX_ITEMS) => getDryRunArtifacts().slice(0, limit);
  const getDryRunArtifactByTaskId = (taskId: string) => getDryRunArtifacts().find((artifact) => artifact.task_id === taskId);
  const getArtifactRegistrySummary = (): OpenClawDryRunArtifactRegistry => ({
    artifacts: getRecentDryRunArtifacts(DEFAULT_MAX_ITEMS),
    max_items: DEFAULT_MAX_ITEMS,
    total_count: artifacts.length,
    last_updated_at: artifacts[artifacts.length - 1]?.created_at ?? null
  });

  const cleanupOldDryRunArtifacts = async (options: CleanupOptions = {}): Promise<MutationResult<OpenClawDryRunCleanupResult>> => {
    const maxItems = options.max_items ?? DEFAULT_MAX_ITEMS;
    repository.addActivityTimelineItem({
      entity_type: "system",
      entity_id: "openclaw-artifact-cleanup",
      event_type: "openclaw_dry_run_artifact_cleanup_started",
      actor_type: "system",
      actor_id: "openclaw-artifact-registry",
      summary: "OpenClaw dry-run artifact cleanup started.",
      action: "openclaw_dry_run_artifact_cleanup_started",
      result: "info",
      metadata_json: { dry_run: true, real_execution_enabled: false }
    });

    const cutoff = options.older_than_days ? Date.now() - options.older_than_days * 86400000 : null;
    const sorted = getDryRunArtifacts();
    const cleanupCandidates = sorted.filter((artifact, index) => index >= maxItems || (cutoff !== null && Date.parse(artifact.created_at) < cutoff));
    const paths = cleanupCandidates.flatMap((artifact) => [artifact.input_file_path, artifact.output_file_path].filter(Boolean) as string[]);
    const blockedPaths = paths.filter((path) => !isAllowedDryRunPath(path));
    if (blockedPaths.length) {
      const result: OpenClawDryRunCleanupResult = {
        status: "blocked",
        cleanup_count: 0,
        retained_count: artifacts.length,
        blocked_paths: blockedPaths,
        deleted_paths: [],
        reason: "Cleanup blocked: path outside .openclaw-dry-run or unsupported file extension."
      };
      const reason = result.reason ?? "Cleanup blocked.";
      const timeline = repository.addActivityTimelineItem({
        entity_type: "system",
        entity_id: "openclaw-artifact-cleanup",
        event_type: "openclaw_dry_run_artifact_cleanup_blocked",
        actor_type: "system",
        actor_id: "openclaw-artifact-registry",
        summary: reason,
        action: "openclaw_dry_run_artifact_cleanup_blocked",
        result: "blocked",
        blockedBy: "safety",
        reason,
        metadata_json: { blocked_paths: blockedPaths, dry_run: true, real_execution_enabled: false }
      });
      return mutationBlocked({ reason, blockedBy: "safety", entity: result, timelineItem: timeline.entity });
    }

    try {
      const { rm } = await import("node:fs/promises");
      const deletedPaths: string[] = [];
      for (const path of paths) {
        await rm(path, { force: true });
        deletedPaths.push(path);
      }
      for (const artifact of cleanupCandidates) {
        const index = artifacts.findIndex((item) => item.id === artifact.id);
        if (index >= 0) artifacts.splice(index, 1);
      }
      const result: OpenClawDryRunCleanupResult = {
        status: "success",
        cleanup_count: cleanupCandidates.length,
        retained_count: artifacts.length,
        blocked_paths: [],
        deleted_paths: deletedPaths
      };
      const timeline = repository.addActivityTimelineItem({
        entity_type: "system",
        entity_id: "openclaw-artifact-cleanup",
        event_type: "openclaw_dry_run_artifact_cleanup_completed",
        actor_type: "system",
        actor_id: "openclaw-artifact-registry",
        summary: `Cleaned ${cleanupCandidates.length} OpenClaw dry-run artifacts.`,
        action: "openclaw_dry_run_artifact_cleanup_completed",
        result: "success",
        metadata_json: { cleanup_count: result.cleanup_count, retained_count: result.retained_count, dry_run: true, real_execution_enabled: false }
      });
      return mutationSuccess(result, timeline.entity);
    } catch (error) {
      const result: OpenClawDryRunCleanupResult = {
        status: "failed",
        cleanup_count: 0,
        retained_count: artifacts.length,
        blocked_paths: [],
        deleted_paths: [],
        reason: error instanceof Error ? error.message : String(error)
      };
      repository.addActivityTimelineItem({
        entity_type: "system",
        entity_id: "openclaw-artifact-cleanup",
        event_type: "openclaw_dry_run_artifact_cleanup_failed",
        actor_type: "system",
        actor_id: "openclaw-artifact-registry",
        summary: result.reason ?? "OpenClaw dry-run artifact cleanup failed.",
        action: "openclaw_dry_run_artifact_cleanup_failed",
        result: "failed",
        reason: result.reason,
        metadata_json: { dry_run: true, real_execution_enabled: false }
      });
      return mutationFailed(result.reason ?? "Cleanup failed.", result);
    }
  };

  return {
    registerDryRunArtifact,
    getDryRunArtifacts,
    getRecentDryRunArtifacts,
    getDryRunArtifactByTaskId,
    cleanupOldDryRunArtifacts,
    getArtifactRegistrySummary
  };
}
