import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

import type { OpenClawTaskPayload, OpenClawTaskResult } from "../src/types/openClawContract";

export interface WrapperRunResult {
  result: OpenClawTaskResult;
  blocked: boolean;
  reason?: string;
}

function now(): string {
  return new Date().toISOString();
}

export function getOpenClawDryRunBlockedReason(payload: Partial<OpenClawTaskPayload>): string | undefined {
  const safety = payload.safety;
  if (!payload.task_id) return "Missing task_id.";
  if (!payload.agent_name) return "Missing agent_name.";
  if (!payload.task_type) return "Missing task_type.";
  if (!safety) return "Missing safety block.";
  if (safety.allow_send_email !== false) return "Blocked: allow_send_email must be false.";
  if (safety.allow_hubspot_update !== false) return "Blocked: allow_hubspot_update must be false.";
  if (safety.allow_external_command !== false) return "Blocked: allow_external_command must be false.";
  if (safety.allow_auto_reply !== false) return "Blocked: allow_auto_reply must be false.";
  if (safety.require_human_approval !== true) return "Blocked: require_human_approval must be true.";
  if (safety.no_real_external_calls !== true) return "Blocked: no_real_external_calls must be true.";
  if (safety.no_email_send !== true) return "Blocked: no_email_send must be true.";
  if (safety.no_direct_hubspot_update !== true) return "Blocked: no_direct_hubspot_update must be true.";
  if (safety.no_external_command !== true) return "Blocked: no_external_command must be true.";
  return undefined;
}

export function buildDryRunWrapperResult(payload: OpenClawTaskPayload): WrapperRunResult {
  const reason = getOpenClawDryRunBlockedReason(payload);
  const base = {
    task_id: payload.task_id,
    agent_name: payload.agent_name,
    task_type: payload.task_type,
    generated_draft: null,
    extracted_entities: {},
    requires_human_approval: true,
    risk_level: payload.risk_level,
    completed_at: now()
  };

  if (reason) {
    return {
      blocked: true,
      reason,
      result: {
        ...base,
        status: "blocked",
        summary: reason,
        suggested_action: "Fix payload safety block before dry-run.",
        next_steps: ["human_review", "fix_safety_payload"],
        blocked_reason: reason,
        error_message: null,
        result_json: { dry_run: true, blocked: true, reason }
      }
    };
  }

  return {
    blocked: false,
    result: {
      ...base,
      status: "dry_run",
      summary: `CLI dry-run prepared for ${payload.task_type}; no OpenClaw command was executed.`,
      suggested_action: "Review dry-run result inside Automation Hub.",
      next_steps: ["review_cli_dry_run_result"],
      blocked_reason: null,
      error_message: null,
      result_json: {
        dry_run: true,
        cli_wrapper: true,
        real_openclaw_executed: false,
        email_sent: false,
        hubspot_written: false
      }
    }
  };
}

export async function runOpenClawDryRunWrapper(inputFilePath: string, outputFilePath: string): Promise<WrapperRunResult> {
  const rawPayload = await readFile(inputFilePath, "utf8");
  const payload = JSON.parse(rawPayload) as OpenClawTaskPayload;
  const result = buildDryRunWrapperResult(payload);
  await mkdir(dirname(outputFilePath), { recursive: true });
  await writeFile(outputFilePath, `${JSON.stringify(result.result, null, 2)}\n`, "utf8");
  return result;
}

async function runCli(): Promise<void> {
  const [, , inputFilePath, outputFilePath] = process.argv;
  if (!inputFilePath || !outputFilePath) {
    throw new Error("Usage: openclaw-dry-run-wrapper.ts <input-json> <output-json>");
  }
  await runOpenClawDryRunWrapper(inputFilePath, outputFilePath);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  runCli().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
