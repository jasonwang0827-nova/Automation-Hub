import { describe, expect, it } from "vitest";
import { renderOpenClawPreviewPage } from "../pages/openClawPreviewPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("OpenClaw preview task selection", () => {
  it("can select different tasks and generate different payloads", () => {
    const store = createAutomationHubStore();

    store.setSelectedOpenClawPreviewTaskId("task-email-analysis-001");
    const first = store.getSelectedOpenClawTaskPreview();
    store.setSelectedOpenClawPreviewTaskId("task-lead-enrichment-001");
    const second = store.getSelectedOpenClawTaskPreview();

    expect(first.payload?.task_id).toBe("task-email-analysis-001");
    expect(second.payload?.task_id).toBe("task-lead-enrichment-001");
    expect(first.payload?.task_id).not.toBe(second.payload?.task_id);
  });

  it("changes dry-run result task_id when selected task changes", () => {
    const store = createAutomationHubStore();

    store.setSelectedOpenClawPreviewTaskId("task-email-analysis-001");
    const first = store.getSelectedOpenClawTaskPreview();
    store.setSelectedOpenClawPreviewTaskId("task-lead-enrichment-001");
    const second = store.getSelectedOpenClawTaskPreview();

    expect(first.dryRunResult?.task_id).toBe("task-email-analysis-001");
    expect(second.dryRunResult?.task_id).toBe("task-lead-enrichment-001");
  });

  it("renders high-risk task as requiring human approval", () => {
    const store = createAutomationHubStore();
    store.setSelectedOpenClawPreviewTaskId("task-draft-review-001");
    const html = renderOpenClawPreviewPage(store);

    expect(html).toContain("task-draft-review-001");
    expect(html).toContain("需要人工审批");
    expect(html).toContain("不允许");
  });
});
