import { describe, expect, it } from "vitest";
import { renderOpenClawPreviewPage } from "../pages/openClawPreviewPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("OpenClaw preview page", () => {
  it("renders automation task list", () => {
    const html = renderOpenClawPreviewPage(createAutomationHubStore());

    expect(html).toContain("OpenClaw 任务预览");
    expect(html).toContain("Automation Task 列表");
    expect(html).toContain("task-email-analysis-001");
    expect(html).toContain("生成预览");
  });

  it("renders payload JSON and validation result", () => {
    const html = renderOpenClawPreviewPage(createAutomationHubStore());

    expect(html).toContain("Payload JSON");
    expect(html).toContain("Validation Result");
    expect(html).toContain("&quot;task_id&quot;");
    expect(html).toContain("Payload validation");
  });

  it("renders dry-run result and safety boundaries", () => {
    const html = renderOpenClawPreviewPage(createAutomationHubStore());

    expect(html).toContain("Dry-run Result JSON");
    expect(html).toContain("&quot;status&quot;: &quot;dry_run&quot;");
    expect(html).toContain("真实 OpenClaw");
    expect(html).toContain("Direct HubSpot update");
    expect(html).toContain("External command");
    expect(html).toContain("blocked");
  });
});
