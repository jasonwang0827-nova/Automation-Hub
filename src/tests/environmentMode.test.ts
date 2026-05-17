import { describe, expect, it } from "vitest";
import { DEFAULT_ENVIRONMENT_MODE, getEnvironmentModeLabel, isRealExecutionDisabled } from "../config/environment";

describe("environment mode", () => {
  it("uses mock as the default environment mode", () => {
    expect(DEFAULT_ENVIRONMENT_MODE).toBe("mock");
    expect(getEnvironmentModeLabel(DEFAULT_ENVIRONMENT_MODE)).toBe("Mock");
  });

  it("does not expose a real execution mode in the current phase", () => {
    expect(isRealExecutionDisabled("mock")).toBe(true);
    expect(isRealExecutionDisabled("dry_run")).toBe(true);
    expect(isRealExecutionDisabled("real_disabled")).toBe(true);
  });
});
