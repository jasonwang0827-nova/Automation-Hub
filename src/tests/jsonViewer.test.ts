import { describe, expect, it } from "vitest";
import { renderJsonViewer } from "../components/jsonViewer";

describe("jsonViewer", () => {
  it("formats payload and result JSON", () => {
    const html = renderJsonViewer("Payload JSON", { task_id: "task-1", nested: { status: "dry_run" } });

    expect(html).toContain("Payload JSON");
    expect(html).toContain("&quot;task_id&quot;");
    expect(html).toContain("&quot;dry_run&quot;");
    expect(html).toContain("<pre");
  });
});
