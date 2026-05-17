import { describe, expect, it } from "vitest";
import { renderActivityTimelinePage } from "../pages/activityTimelinePage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("Activity Timeline dry-run filters", () => {
  it("filters openclaw_cli_dry_run_completed", async () => {
    const store = createAutomationHubStore(undefined, "dry_run");
    await store.runOpenClawCliDryRunWrapper("task-email-analysis-001");

    const completed = store.getActivityTimelineItems({ action: "openclaw_cli_dry_run_completed" });

    expect(completed.length).toBeGreaterThan(0);
    expect(completed[0]?.metadata_json?.input_file_path).toContain(".openclaw-dry-run");
    expect(completed[0]?.metadata_json?.output_file_path).toContain(".openclaw-dry-run");
  });

  it("filters openclaw_cli_dry_run_blocked", async () => {
    const store = createAutomationHubStore(undefined, "mock");
    await store.runOpenClawCliDryRunWrapper("task-email-analysis-001");

    const blocked = store.getActivityTimelineItems({ action: "openclaw_cli_dry_run_blocked" });

    expect(blocked.length).toBeGreaterThan(0);
    expect(blocked[0]?.result).toBe("blocked");
  });

  it("renders dry-run quick filters and metadata", async () => {
    const store = createAutomationHubStore(undefined, "dry_run");
    await store.runOpenClawCliDryRunWrapper("task-email-analysis-001");
    const html = renderActivityTimelinePage(store);

    expect(html).toContain("OpenClaw dry-run");
    expect(html).toContain("Dry-run success");
    expect(html).toContain("input:");
    expect(html).toContain("output:");
    expect(html).toContain("safety_check_passed");
  });
});
