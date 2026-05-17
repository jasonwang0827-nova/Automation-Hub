import type { EnvironmentMode } from "../config/environment";
import { DEFAULT_ENVIRONMENT_MODE } from "../config/environment";
import { featureFlags } from "../config/featureFlags";
import { mockEmailAdapter } from "./mockEmailAdapter";
import { mockHubSpotAdapter } from "./mockHubSpotAdapter";
import { mockOpenClawAdapter } from "./mockOpenClawAdapter";
import { openClawCliDryRunAdapter } from "./openClawCliDryRunAdapter";
import type { EmailAdapter, HubSpotAdapter, OpenClawAdapter } from "./types";

function adapterName(prefix: string, mode: EnvironmentMode): string {
  if (mode === "mock") return prefix;
  if (mode === "dry_run") return `${prefix}:dryRunPlaceholder`;
  return `${prefix}:realDisabled`;
}

export function createEmailAdapter(mode: EnvironmentMode = DEFAULT_ENVIRONMENT_MODE): EmailAdapter {
  if (!featureFlags.enableMockAdapters && mode === "mock") {
    return {
      ...mockEmailAdapter,
      adapterName: adapterName("mockEmailAdapter", "real_disabled"),
      mode: "real_disabled",
      getAdapterMode: () => "real_disabled"
    };
  }
  return { ...mockEmailAdapter, adapterName: adapterName("mockEmailAdapter", mode), mode, getAdapterMode: () => mode };
}

export function createOpenClawAdapter(mode: EnvironmentMode = DEFAULT_ENVIRONMENT_MODE): OpenClawAdapter {
  const withMode = (adapterMode: EnvironmentMode, name = adapterName("mockOpenClawAdapter", adapterMode)): OpenClawAdapter => ({
    ...mockOpenClawAdapter,
    adapterName: name,
    mode: adapterMode,
    getOpenClawAdapterMode: () => adapterMode,
    getDryRunBoundaryStatus: () => ({
      adapter_mode: adapterMode,
      dry_run_supported: true,
      dry_run_placeholder: adapterMode !== "mock",
      real_execution_enabled: false,
      email_send_enabled: false,
      hubspot_write_enabled: false,
      external_command_blocked: true,
      direct_hubspot_update_blocked: true
    }),
    validateDryRunCapability: () => ({
      status: "dry_run",
      ok: true,
      blocked: false,
      mock: true,
      data: {
        adapter_mode: adapterMode,
        dry_run_supported: true,
        dry_run_placeholder: adapterMode !== "mock",
        real_execution_enabled: false,
        email_send_enabled: false,
        hubspot_write_enabled: false,
        external_command_blocked: true,
        direct_hubspot_update_blocked: true
      }
    }),
    getCliDryRunStatus: () => ({
      adapter_mode: adapterMode,
      available: adapterMode === "dry_run",
      dry_run_supported: true,
      real_execution_enabled: false,
      wrapper_available: adapterMode === "dry_run",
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
    }),
    getLastCliDryRunFilePaths: () => ({ input_file_path: null, output_file_path: null }),
    getLastSafetyCheck: () => null
  });

  if (!featureFlags.enableRealOpenClawExecution || mode !== "mock") {
    if (mode === "dry_run" && featureFlags.enableOpenClawCliDryRun) {
      return openClawCliDryRunAdapter;
    }
    return withMode(mode);
  }
  return withMode("mock", "mockOpenClawAdapter");
}

export function createHubSpotAdapter(mode: EnvironmentMode = DEFAULT_ENVIRONMENT_MODE): HubSpotAdapter {
  if (!featureFlags.enableRealHubSpotSync || mode !== "mock") {
    return { ...mockHubSpotAdapter, adapterName: adapterName("mockHubSpotAdapter", mode), mode };
  }
  return { ...mockHubSpotAdapter, mode };
}
