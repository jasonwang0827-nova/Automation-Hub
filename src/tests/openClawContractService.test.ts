import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createOpenClawContractService } from "../services/openClawContractService";

describe("OpenClaw contract service", () => {
  it("builds payload with task_id, task_type, and agent_name", () => {
    const repository = createMockAutomationHubRepository();
    repository.assignTaskToAgent("task-email-analysis-001", "agent-nova");
    const service = createOpenClawContractService(repository);
    const payload = service.buildOpenClawTaskPayload("task-email-analysis-001");

    expect(payload.task_id).toBe("task-email-analysis-001");
    expect(payload.task_type).toBe("email_analysis");
    expect(payload.agent_name).toBe("nova");
  });

  it("includes safety information in payload", () => {
    const repository = createMockAutomationHubRepository();
    repository.assignTaskToAgent("task-email-analysis-001", "agent-nova");
    const payload = createOpenClawContractService(repository).buildOpenClawTaskPayload("task-email-analysis-001");

    expect(payload.safety.no_real_external_calls).toBe(true);
    expect(payload.safety.no_email_send).toBe(true);
    expect(payload.safety.no_direct_hubspot_update).toBe(true);
    expect(payload.safety.no_external_command).toBe(true);
  });

  it("forces high-risk task payloads to require human approval", () => {
    const repository = createMockAutomationHubRepository();
    const payload = createOpenClawContractService(repository).buildOpenClawTaskPayload("task-draft-review-001");

    expect(payload.risk_level).toBe("high");
    expect(payload.human_approval_required).toBe(true);
    expect(payload.safety.human_approval_required).toBe(true);
  });

  it("rejects payloads missing task_id or agent_name", () => {
    const service = createOpenClawContractService();

    expect(service.validateOpenClawTaskPayload({ agent_name: "nova" })).toBe(false);
    expect(service.validateOpenClawTaskPayload({ task_id: "task-1" })).toBe(false);
  });

  it("builds blocked and dry-run results", () => {
    const repository = createMockAutomationHubRepository();
    repository.assignTaskToAgent("task-email-analysis-001", "agent-nova");
    const service = createOpenClawContractService(repository);

    expect(service.buildBlockedOpenClawResult("task-email-analysis-001", "Blocked").status).toBe("blocked");
    expect(service.buildBlockedOpenClawResult("task-email-analysis-001", "Blocked").blocked_reason).toBe("Blocked");
    expect(service.buildDryRunOpenClawResult("task-email-analysis-001").status).toBe("dry_run");
  });
});
