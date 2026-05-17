export interface FeatureFlags {
  enableRealEmailRead: boolean;
  enableRealEmailSend: boolean;
  enableRealHubSpotSync: boolean;
  enableRealOpenClawExecution: boolean;
  enableRealSocialIntake: boolean;
  enableDatabasePersistence: boolean;
  enableOpenClawCliDryRun: boolean;
  enableDryRunAdapters: boolean;
  enableMockAdapters: boolean;
}

export const featureFlags: FeatureFlags = {
  enableRealEmailRead: false,
  enableRealEmailSend: false,
  enableRealHubSpotSync: false,
  enableRealOpenClawExecution: false,
  enableRealSocialIntake: false,
  enableDatabasePersistence: false,
  enableOpenClawCliDryRun: true,
  enableDryRunAdapters: true,
  enableMockAdapters: true
};

export function getFeatureFlags(): FeatureFlags {
  return featureFlags;
}
