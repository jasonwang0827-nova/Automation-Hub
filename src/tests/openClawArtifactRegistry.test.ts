import { describe, expect, it } from "vitest";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("OpenClaw artifact registry", () => {
  it("registers artifact after dry-run completed", async () => {
    const store = createAutomationHubStore(undefined, "dry_run");
    await store.runOpenClawCliDryRunWrapper("task-email-analysis-001");

    const artifacts = store.getDryRunArtifacts();

    expect(artifacts.length).toBeGreaterThan(0);
    expect(artifacts[0]?.task_id).toBe("task-email-analysis-001");
    expect(artifacts[0]?.agent_name).toBeTruthy();
    expect(artifacts[0]?.input_file_path).toContain(".openclaw-dry-run");
    expect(artifacts[0]?.output_file_path).toContain(".openclaw-dry-run");
  });

  it("returns recent N artifacts and default summary max 20", async () => {
    const store = createAutomationHubStore(undefined, "dry_run");
    await store.runOpenClawCliDryRunWrapper("task-email-analysis-001");
    await store.runOpenClawCliDryRunWrapper("task-lead-enrichment-001");

    expect(store.getRecentDryRunArtifacts(1)).toHaveLength(1);
    expect(store.getArtifactRegistrySummary().max_items).toBe(20);
  });
});
