import type { AutomationTask, ID, Nullable, RiskLevel, SourceType } from "./domain";

export interface OpenClawAgentCapability {
  capability_name: AutomationTask["task_type"] | string;
  risk_level_limit: RiskLevel;
  requires_human_approval: boolean;
}

export interface OpenClawTaskTarget {
  lead_id: Nullable<ID>;
  customer_id: Nullable<ID>;
  email_message_id: Nullable<ID>;
  hubspot_sync_log_id?: Nullable<ID>;
}

export interface OpenClawTaskContext {
  lead?: Record<string, unknown>;
  customer?: Record<string, unknown>;
  email_message?: Record<string, unknown>;
  routing_policy?: Record<string, unknown>;
  agent?: Record<string, unknown>;
}

export interface OpenClawTaskInstruction {
  objective: string;
  allowed_actions: string[];
  prohibited_actions: string[];
  expected_output: string;
}

export interface OpenClawTaskSafety {
  environment_mode: "mock" | "dry_run" | "real_disabled";
  no_real_external_calls: boolean;
  no_email_send: boolean;
  no_direct_hubspot_update: boolean;
  no_external_command: boolean;
  allow_send_email: false;
  allow_hubspot_update: false;
  allow_external_command: false;
  allow_auto_reply: false;
  require_human_approval: true;
  human_approval_required: boolean;
  risk_level: RiskLevel;
  blocked_terms: string[];
}

export interface OpenClawTaskPayload {
  task_id: ID;
  task_type: AutomationTask["task_type"];
  agent_name: string;
  business_unit_id: Nullable<ID>;
  client_id: Nullable<ID>;
  priority: AutomationTask["priority"];
  risk_level: RiskLevel;
  human_approval_required: boolean;
  source_type: SourceType | string;
  source_account_id: Nullable<ID>;
  target: OpenClawTaskTarget;
  context: OpenClawTaskContext;
  instructions: OpenClawTaskInstruction[];
  safety: OpenClawTaskSafety;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface OpenClawTaskError {
  error_code: string;
  error_message: string;
  retryable: boolean;
}

export interface OpenClawTaskResult {
  task_id: ID;
  agent_name: string;
  task_type: AutomationTask["task_type"];
  status: "success" | "blocked" | "failed" | "dry_run";
  summary: string;
  suggested_action: string;
  generated_draft: Nullable<string>;
  extracted_entities: Record<string, unknown>;
  next_steps: string[];
  requires_human_approval: boolean;
  risk_level: RiskLevel;
  blocked_reason: Nullable<string>;
  error_message: Nullable<string>;
  result_json: Record<string, unknown>;
  completed_at: string;
}

export interface OpenClawBlockedResult extends OpenClawTaskResult {
  status: "blocked";
  blocked_reason: string;
}

export interface OpenClawCliDryRunSafetyCheck {
  allow_send_email: boolean;
  allow_hubspot_update: boolean;
  allow_external_command: boolean;
  allow_auto_reply: boolean;
  require_human_approval: boolean;
  no_real_external_calls: boolean;
  no_email_send: boolean;
  no_direct_hubspot_update: boolean;
  no_external_command: boolean;
  passed: boolean;
}

export interface OpenClawCliDryRunLastRun {
  input_file_path: string;
  output_file_path: string;
  task_id: ID;
  agent_name: string;
  task_type: AutomationTask["task_type"];
  status: OpenClawTaskResult["status"];
  blocked_reason: Nullable<string>;
  error_message: Nullable<string>;
  safety_check: OpenClawCliDryRunSafetyCheck;
  run_at: string;
}

export interface OpenClawCliDryRunStatus {
  adapter_mode: "mock" | "dry_run" | "real_disabled";
  available: boolean;
  dry_run_supported: boolean;
  real_execution_enabled: false;
  wrapper_available: boolean;
  last_input_file_path: Nullable<string>;
  last_output_file_path: Nullable<string>;
  last_task_id: Nullable<ID>;
  last_agent_name: Nullable<string>;
  last_task_type: Nullable<AutomationTask["task_type"]>;
  last_status: Nullable<OpenClawTaskResult["status"]>;
  last_blocked_reason: Nullable<string>;
  last_error_message: Nullable<string>;
  last_safety_check: Nullable<OpenClawCliDryRunSafetyCheck>;
  last_run_at: Nullable<string>;
}

export interface OpenClawDryRunArtifact {
  id: ID;
  profile_id?: Nullable<ID>;
  task_id: ID;
  agent_name: string;
  task_type: AutomationTask["task_type"];
  status: OpenClawTaskResult["status"] | "pending";
  input_file_path: string;
  output_file_path: Nullable<string>;
  safety_check_passed: boolean;
  blocked_reason: Nullable<string>;
  error_message: Nullable<string>;
  adapter_mode: "mock" | "dry_run" | "real_disabled";
  dry_run: true;
  real_execution_enabled: false;
  created_at: string;
  metadata_json: Record<string, unknown>;
}

export interface OpenClawDryRunArtifactRegistry {
  artifacts: OpenClawDryRunArtifact[];
  max_items: number;
  total_count: number;
  last_updated_at: Nullable<string>;
}

export interface OpenClawDryRunCleanupResult {
  status: "success" | "blocked" | "failed";
  cleanup_count: number;
  retained_count: number;
  blocked_paths: string[];
  deleted_paths: string[];
  reason?: string;
}

export type OpenClawEnvironmentProfileStatus = "active" | "inactive" | "unavailable";

export interface OpenClawEnvironmentProfile {
  id: ID;
  profile_name: string;
  agent_name: Nullable<string>;
  workspace_path: string;
  command_name: "openclaw";
  environment_mode: "mock" | "dry_run" | "real_disabled";
  adapter_mode: "mock" | "dry_run" | "real_disabled";
  dry_run_enabled: boolean;
  real_execution_enabled: false;
  safe_detection_only: true;
  business_unit_id: Nullable<ID>;
  client_id: Nullable<ID>;
  status: OpenClawEnvironmentProfileStatus;
  last_detection_status: Nullable<OpenClawCliOverallStatus>;
  last_detection_at: Nullable<string>;
  last_dry_run_status: Nullable<OpenClawTaskResult["status"]>;
  last_dry_run_at: Nullable<string>;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface OpenClawDetectionAuditRecord {
  id: ID;
  profile_id: ID;
  profile_name: string;
  agent_name: Nullable<string>;
  workspace_path: string;
  command_name: "openclaw";
  detection_result: OpenClawCliDetectionResult;
  detection_status: OpenClawCliOverallStatus;
  real_execution_enabled: false;
  safe_detection_only: true;
  created_at: string;
}

export interface OpenClawDryRunAuditRecord {
  id: ID;
  profile_id: ID;
  profile_name: string;
  agent_name: Nullable<string>;
  task_id: ID;
  task_type: AutomationTask["task_type"];
  dry_run_result: OpenClawTaskResult;
  dry_run_status: OpenClawTaskResult["status"];
  input_file_path: Nullable<string>;
  output_file_path: Nullable<string>;
  real_execution_enabled: false;
  safe_detection_only: true;
  created_at: string;
}

export type OpenClawCliDetectionMode = "safe_detection_only";
export type OpenClawCliOverallStatus = "not_checked" | "available" | "unavailable" | "partial" | "failed";

export interface OpenClawCliCapabilityStatus {
  command_name: "openclaw";
  command_available: boolean;
  version_detected: boolean;
  version_output: Nullable<string>;
  detection_mode: OpenClawCliDetectionMode;
  real_execution_enabled: false;
  safe_detection_only: true;
  detected_at: Nullable<string>;
  error_message: Nullable<string>;
}

export interface OpenClawWorkspaceStatus {
  workspace_path: string;
  exists: boolean;
  readable: boolean;
  is_directory: boolean;
  config_detected: boolean;
  notes: string;
}

export interface OpenClawAgentWorkspaceStatus {
  agent_name: string;
  workspace_path: string;
  exists: boolean;
  readable: boolean;
  status: "available" | "missing" | "unreadable";
  capabilities: string[];
  notes: string;
}

export interface OpenClawCliDetectionSafety {
  real_execution_enabled: false;
  safe_detection_only: true;
  allowed_commands: string[];
  forbidden_commands: string[];
  forbidden_commands_blocked: true;
}

export interface OpenClawCliDetectionResult {
  cli: OpenClawCliCapabilityStatus;
  workspaces: OpenClawWorkspaceStatus[];
  agents: OpenClawAgentWorkspaceStatus[];
  safety: OpenClawCliDetectionSafety;
  overall_status: OpenClawCliOverallStatus;
  detected_at: string;
}
