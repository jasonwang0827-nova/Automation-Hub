import { DEFAULT_ENVIRONMENT_MODE, type EnvironmentMode } from "../config/environment";
import { featureFlags, type FeatureFlags } from "../config/featureFlags";
import { mockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type { AutomationHubRepository } from "../repositories/types";
import type { FeatureFlagStatus, SystemHealthStatus } from "../types/domain";
import { mutationBlocked, type MutationResult } from "../types/mutation";
import type { OpenClawCliDryRunStatus } from "../types/openClawContract";

export interface SystemHealthServiceOptions {
  repository?: AutomationHubRepository;
  environmentMode?: EnvironmentMode;
  flags?: FeatureFlags;
  getOpenClawCliDryRunStatus?: () => OpenClawCliDryRunStatus;
}

export interface SystemHealthService {
  getSystemHealthStatus(): SystemHealthStatus;
  getDisabledRealOperations(): string[];
  getEnabledMockBoundaries(): string[];
  getLatestSystemHealthAuditSummary(): {
    audited_at: string | null;
    result: "success" | "blocked" | "failed" | "info" | "allowed" | null;
    reason?: string;
  };
  getOpenClawCliDryRunStatus(): OpenClawCliDryRunStatus;
  getLastOpenClawDryRunAudit(): {
    audited_at: string | null;
    result: "success" | "blocked" | "failed" | "info" | "allowed" | null;
    action?: string;
    reason?: string;
  };
  auditSystemHealth(): MutationResult<SystemHealthStatus>;
}

function now(): string {
  return new Date().toISOString();
}

function buildFeatureFlagStatus(flags: FeatureFlags): FeatureFlagStatus[] {
  return [
    {
      flag_name: "enableRealEmailRead",
      enabled: flags.enableRealEmailRead,
      category: "real_integration",
      description: "真实邮箱读取"
    },
    {
      flag_name: "enableRealEmailSend",
      enabled: flags.enableRealEmailSend,
      category: "real_integration",
      description: "真实邮件发送"
    },
    {
      flag_name: "enableRealHubSpotSync",
      enabled: flags.enableRealHubSpotSync,
      category: "real_integration",
      description: "真实 HubSpot 同步"
    },
    {
      flag_name: "enableRealOpenClawExecution",
      enabled: flags.enableRealOpenClawExecution,
      category: "real_integration",
      description: "真实 OpenClaw 执行"
    },
    {
      flag_name: "enableRealSocialIntake",
      enabled: flags.enableRealSocialIntake,
      category: "real_integration",
      description: "真实社交平台 intake"
    },
    {
      flag_name: "enableDatabasePersistence",
      enabled: flags.enableDatabasePersistence,
      category: "real_integration",
      description: "数据库持久化"
    },
    {
      flag_name: "enableDryRunAdapters",
      enabled: flags.enableDryRunAdapters,
      category: "dry_run",
      description: "Dry-run adapters"
    },
    {
      flag_name: "enableMockAdapters",
      enabled: flags.enableMockAdapters,
      category: "mock_boundary",
      description: "Mock adapters"
    }
  ];
}

export function createSystemHealthService({
  repository = mockAutomationHubRepository,
  environmentMode = DEFAULT_ENVIRONMENT_MODE,
  flags = featureFlags,
  getOpenClawCliDryRunStatus: getCliStatus
}: SystemHealthServiceOptions = {}): SystemHealthService {
  const emptyCliStatus = (): OpenClawCliDryRunStatus => ({
    adapter_mode: environmentMode,
    available: environmentMode === "dry_run",
    dry_run_supported: true,
    real_execution_enabled: false,
    wrapper_available: environmentMode === "dry_run",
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
  });

  const getOpenClawCliDryRunStatus = () => getCliStatus?.() ?? emptyCliStatus();

  const getSystemHealthStatus = (): SystemHealthStatus => {
    const realOperationsEnabled =
      flags.enableRealEmailRead ||
      flags.enableRealEmailSend ||
      flags.enableRealHubSpotSync ||
      flags.enableRealOpenClawExecution ||
      flags.enableRealSocialIntake ||
      flags.enableDatabasePersistence;

    const cliStatus = getOpenClawCliDryRunStatus();
    const activeReadOnlyAccounts = repository.getActiveReadOnlyMailAccounts();
    const latestMailFetch = repository
      .getMailFetchLogs()
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

    return {
      environment_mode: environmentMode,
      repository_mode: {
        repository_name: "AutomationHubRepository",
        mode: environmentMode,
        is_mock_backed: true,
        database_persistence_enabled: flags.enableDatabasePersistence,
        real_external_operations_enabled: realOperationsEnabled
      },
      adapter_modes: repository.getAdapterModes().map((adapter) => ({
        ...adapter,
        factory_source: "adapter_factory"
      })),
      feature_flags: buildFeatureFlagStatus(flags),
      integration_health: repository.getIntegrationHealth(),
      mock_boundary_status: repository.getMockBoundaryStatus(),
      real_operations_enabled: realOperationsEnabled,
      database_persistence_enabled: flags.enableDatabasePersistence,
      email_send_enabled: flags.enableRealEmailSend,
      mail_read_only_enabled: activeReadOnlyAccounts.length > 0,
      active_read_only_mail_account_count: activeReadOnlyAccounts.length,
      last_mail_fetch_status: latestMailFetch?.fetch_status ?? null,
      hubspot_sync_enabled: flags.enableRealHubSpotSync,
      openclaw_execution_enabled: flags.enableRealOpenClawExecution,
      openclaw_cli_dry_run_status: cliStatus,
      last_openclaw_dry_run_at: cliStatus.last_run_at,
      last_openclaw_dry_run_result: cliStatus.last_status,
      last_openclaw_safety_check_passed: cliStatus.last_safety_check?.passed ?? null,
      generated_at: now()
    };
  };

  const getDisabledRealOperations = () =>
    buildFeatureFlagStatus(flags)
      .filter((item) => item.category === "real_integration" && !item.enabled)
      .map((item) => item.description);

  const getEnabledMockBoundaries = () =>
    buildFeatureFlagStatus(flags)
      .filter((item) => item.category !== "real_integration" && item.enabled)
      .map((item) => item.description);

  const getLatestSystemHealthAuditSummary = () => {
    const audits = repository
      .getActivityTimelineItems({ entity_type: "system" })
      .filter((item) => item.action === "system_health_audit" || item.event_type === "system_health_audit");
    const latest = audits[audits.length - 1];
    return {
      audited_at: latest?.created_at ?? null,
      result: latest?.result ?? null,
      reason: latest?.reason
    };
  };

  const getLastOpenClawDryRunAudit = () => {
    const actions = new Set([
      "openclaw_cli_dry_run_payload_written",
      "openclaw_cli_dry_run_started",
      "openclaw_cli_dry_run_completed",
      "openclaw_cli_dry_run_blocked",
      "openclaw_cli_dry_run_failed"
    ]);
    const audits = repository
      .getActivityTimelineItems({ entity_type: "automation_task" })
      .filter((item) => actions.has(item.action ?? item.event_type));
    const latest = audits[audits.length - 1];
    return {
      audited_at: latest?.created_at ?? null,
      result: latest?.result ?? null,
      action: latest?.action,
      reason: latest?.reason
    };
  };

  const auditSystemHealth = (): MutationResult<SystemHealthStatus> => {
    const status = getSystemHealthStatus();
    const disabledRealOperations = getDisabledRealOperations();
    const enabledFeatureFlags = status.feature_flags.filter((flag) => flag.enabled).map((flag) => flag.flag_name);
    const metadata = {
      environment_mode: status.environment_mode,
      real_operations_enabled: status.real_operations_enabled,
      disabled_real_operations: disabledRealOperations,
      enabled_feature_flags: enabledFeatureFlags,
      adapter_modes: status.adapter_modes.map((adapter) => ({
        adapter_name: adapter.adapter_name,
        mode: adapter.mode,
        real_writes_enabled: adapter.real_writes_enabled
      })),
      openclaw_cli_dry_run_status: status.openclaw_cli_dry_run_status
    };

    if (status.real_operations_enabled) {
      const reason = "危险配置：存在真实外部操作 feature flag 被启用";
      const timelineResult = repository.addActivityTimelineItem({
        entity_type: "system",
        entity_id: "system-health",
        entity_label: "System Health",
        event_type: "system_health_audit",
        actor_type: "system",
        actor_id: "system-health-service",
        summary: reason,
        action: "system_health_audit",
        result: "blocked",
        reason,
        blockedBy: "safety",
        riskLevel: "high",
        requiresHumanApproval: true,
        metadata_json: metadata
      });

      return mutationBlocked({
        reason,
        blockedBy: "safety",
        requiresHumanApproval: true,
        riskLevel: "high",
        entity: status,
        timelineItem: timelineResult.entity
      });
    }

    const timelineResult = repository.addActivityTimelineItem({
      entity_type: "system",
      entity_id: "system-health",
      entity_label: "System Health",
      event_type: "system_health_audit",
      actor_type: "system",
      actor_id: "system-health-service",
      summary: "系统健康检查通过：真实外部操作全部禁用。",
      action: "system_health_audit",
      result: "success",
      metadata_json: metadata
    });

    return {
      status: "success",
      allowed: true,
      entity: status,
      timelineItem: timelineResult.entity
    };
  };

  return {
    getSystemHealthStatus,
    getDisabledRealOperations,
    getEnabledMockBoundaries,
    getLatestSystemHealthAuditSummary,
    getOpenClawCliDryRunStatus,
    getLastOpenClawDryRunAudit,
    auditSystemHealth
  };
}

export const systemHealthService = createSystemHealthService();
