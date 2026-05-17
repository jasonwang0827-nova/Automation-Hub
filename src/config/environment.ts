export type EnvironmentMode = "mock" | "dry_run" | "real_disabled";

export const DEFAULT_ENVIRONMENT_MODE: EnvironmentMode = "mock";

export function getEnvironmentModeLabel(mode: EnvironmentMode): string {
  switch (mode) {
    case "mock":
      return "Mock";
    case "dry_run":
      return "Dry-run";
    case "real_disabled":
      return "Real disabled";
  }
}

export function isRealExecutionDisabled(mode: EnvironmentMode): boolean {
  return mode === "real_disabled" || mode === "dry_run" || mode === "mock";
}
