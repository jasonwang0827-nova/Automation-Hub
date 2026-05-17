import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createSystemHealthService } from "../services/systemHealthService";

describe("environment audit timeline", () => {
  it("auditSystemHealth writes a success Activity Timeline item", () => {
    const repository = createMockAutomationHubRepository();
    const service = createSystemHealthService({ repository });
    const before = repository.getActivityTimelineItems({ entity_type: "system" }).length;
    const result = service.auditSystemHealth();
    const afterItems = repository.getActivityTimelineItems({ entity_type: "system" });
    const lastItem = afterItems[afterItems.length - 1];

    expect(result.status).toBe("success");
    expect(afterItems.length).toBe(before + 1);
    expect(lastItem?.action).toBe("system_health_audit");
    expect(lastItem?.result).toBe("success");
    expect(lastItem?.metadata_json?.environment_mode).toBe("mock");
    expect(lastItem?.metadata_json?.real_operations_enabled).toBe(false);
  });

  it("system health audit metadata records disabled operations and adapter modes", () => {
    const repository = createMockAutomationHubRepository();
    const service = createSystemHealthService({ repository });
    service.auditSystemHealth();
    const items = repository.getActivityTimelineItems({ entity_type: "system" });
    const item = items[items.length - 1];

    expect(item?.metadata_json?.disabled_real_operations).toBeInstanceOf(Array);
    expect(item?.metadata_json?.adapter_modes).toBeInstanceOf(Array);
  });
});
