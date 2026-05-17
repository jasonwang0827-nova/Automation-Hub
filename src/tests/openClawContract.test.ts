import { describe, expect, it } from "vitest";
import type { OpenClawTaskPayload, OpenClawTaskResult } from "../types/openClawContract";

describe("OpenClaw JSON contract types", () => {
  it("accepts task payloads with required routing and safety fields", () => {
    const payload: OpenClawTaskPayload = {
      task_id: "task-1",
      task_type: "email_analysis",
      agent_name: "nova",
      business_unit_id: "bu-1",
      client_id: null,
      priority: "normal",
      risk_level: "low",
      human_approval_required: false,
      source_type: "email",
      source_account_id: "mail-1",
      target: { lead_id: "lead-1", customer_id: null, email_message_id: "email-1" },
      context: {},
      instructions: [
        {
          objective: "Analyze mock email",
          allowed_actions: ["analyze"],
          prohibited_actions: ["send_email"],
          expected_output: "OpenClawTaskResult"
        }
      ],
      safety: {
        environment_mode: "mock",
        no_real_external_calls: true,
        no_email_send: true,
        no_direct_hubspot_update: true,
        no_external_command: true,
        allow_send_email: false,
        allow_hubspot_update: false,
        allow_external_command: false,
        allow_auto_reply: false,
        require_human_approval: true,
        human_approval_required: false,
        risk_level: "low",
        blocked_terms: []
      },
      metadata: { mock: true },
      created_at: "2026-05-17T00:00:00.000Z"
    };

    expect(payload.task_id).toBe("task-1");
    expect(payload.safety.no_email_send).toBe(true);
  });

  it("accepts task result contract fields", () => {
    const result: OpenClawTaskResult = {
      task_id: "task-1",
      agent_name: "nova",
      task_type: "email_analysis",
      status: "success",
      summary: "Mock complete",
      suggested_action: "Review",
      generated_draft: null,
      extracted_entities: {},
      next_steps: ["review"],
      requires_human_approval: false,
      risk_level: "low",
      blocked_reason: null,
      error_message: null,
      result_json: { mock: true },
      completed_at: "2026-05-17T00:00:00.000Z"
    };

    expect(result.status).toBe("success");
    expect(result.result_json.mock).toBe(true);
  });
});
