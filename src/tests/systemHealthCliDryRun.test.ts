import { describe, expect, it } from "vitest";
import { renderSystemHealthPage } from "../pages/systemHealthPage";
import { createAutomationHubStore } from "../store/automationHubStore";

describe("System Health CLI dry-run integration", () => {
  it("includes OpenClaw CLI dry-run status in system health", () => {
    const store = createAutomationHubStore(undefined, "dry_run");
    const status = store.getSystemHealthStatus();

    expect(status.openclaw_cli_dry_run_status.real_execution_enabled).toBe(false);
    expect(status.openclaw_cli_dry_run_status.dry_run_supported).toBe(true);
    expect(status.openclaw_execution_enabled).toBe(false);
  });

  it("renders OpenClaw CLI dry-run status and real execution disabled", () => {
    const html = renderSystemHealthPage(createAutomationHubStore(undefined, "dry_run"));

    expect(html).toContain("OpenClaw CLI Dry-run 状态");
    expect(html).toContain("真实 OpenClaw 执行仍然关闭");
    expect(html).toContain("当前仅允许 dry-run wrapper");
    expect(html).toContain("不会发送邮件");
    expect(html).toContain("不会写入 HubSpot");
  });
});
