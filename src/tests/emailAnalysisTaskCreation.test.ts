import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";

describe("email analysis task creation", () => {
  it("mapping creates pending email_analysis automation task", () => {
    const repository = createMockAutomationHubRepository();
    const service = createEmailIntelligenceService(repository);

    const result = service.mapEmailToLeadInbox("email-gmail-high-risk-001");
    const task = repository.getAutomationTasks().find((item) => item.id === result.entity?.automation_task_id);

    expect(task?.task_type).toBe("email_analysis");
    expect(task?.task_status).toBe("pending");
    expect(task?.source_type).toBe("email");
    expect(task?.email_message_id).toBe("email-gmail-high-risk-001");
    expect(task?.payload_json.no_email_send).toBe(true);
    expect(task?.payload_json.no_hubspot_write).toBe(true);
  });
});
