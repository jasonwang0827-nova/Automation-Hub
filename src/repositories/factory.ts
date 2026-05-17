import type { EnvironmentMode } from "../config/environment";
import { DEFAULT_ENVIRONMENT_MODE } from "../config/environment";
import { featureFlags } from "../config/featureFlags";
import type { AdapterMode, IntegrationHealthItem } from "../types/domain";
import { createMockAutomationHubRepository, mockAutomationHubRepository } from "./mockAutomationHubRepository";
import type { AutomationHubRepository } from "./types";

function withBoundaryMode(repository: AutomationHubRepository, mode: EnvironmentMode): AutomationHubRepository {
  if (mode === "mock") return repository;

  return {
    ...repository,
    getIntegrationHealth: (): IntegrationHealthItem[] =>
      repository.getIntegrationHealth().map((item) => ({
        ...item,
        mode: mode === "dry_run" ? "dry_run" : "disabled",
        status: mode === "dry_run" ? "mock_only" : "disabled",
        can_write: false,
        reason:
          mode === "dry_run"
            ? `${item.integration_name} is using mock data through a dry-run placeholder.`
            : `${item.integration_name} real integration is disabled by environment mode.`
      })),
    getMockBoundaryStatus: () => ({
      ...repository.getMockBoundaryStatus(),
      external_apis_disabled: true,
      database_writes_disabled: true,
      automatic_email_sending_disabled: true,
      hubspot_writes_blocked: true,
      openclaw_real_execution_blocked: true,
      social_apis_disabled: true
    }),
    getAdapterModes: (): AdapterMode[] =>
      repository.getAdapterModes().map((adapter) => ({
        ...adapter,
        mode: mode === "dry_run" ? "dry_run" : "disabled",
        is_mock: true,
        supports_dry_run: true,
        real_writes_enabled: false
      }))
  };
}

export function createAutomationHubRepository(mode: EnvironmentMode = DEFAULT_ENVIRONMENT_MODE): AutomationHubRepository {
  if (mode === "mock") {
    return mockAutomationHubRepository;
  }

  const repository = createMockAutomationHubRepository();

  if (mode === "dry_run" && featureFlags.enableDryRunAdapters) {
    return withBoundaryMode(repository, "dry_run");
  }

  return withBoundaryMode(repository, "real_disabled");
}
