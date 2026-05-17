export type ID = string;
export type DateTimeString = string;
export type Nullable<T> = T | null;

export type RiskLevel = "low" | "medium" | "high";
export type BlockedBy = "safety" | "lifecycle" | "permission" | "mock_boundary";
export type SourceType = "manual" | "email" | "social" | "openclaw" | "form" | "import" | "hubspot";
export type SourcePlatform =
  | "manual"
  | "gmail"
  | "outlook"
  | "imap"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "reddit"
  | "website_form"
  | "csv_excel"
  | "hubspot"
  | "openclaw";

export interface BusinessUnit {
  id: ID;
  name: string;
  unit_type: "internal" | "agency" | "service_client";
  status: "active" | "paused" | "archived";
  created_at: DateTimeString;
}

export interface Client {
  id: ID;
  business_unit_id: ID;
  client_name: string;
  status: "active" | "paused" | "archived";
  created_at: DateTimeString;
}

export interface Lead {
  id: ID;
  business_unit_id: ID;
  client_id: Nullable<ID>;
  lead_name: string;
  company_name: Nullable<string>;
  email: Nullable<string>;
  phone: Nullable<string>;
  source_type: SourceType;
  source_platform: SourcePlatform;
  source_account_id: Nullable<ID>;
  created_by_type: "human" | "agent" | "system" | "import" | "sync";
  created_by_id: ID;
  import_batch_id: Nullable<ID>;
  confidence_score: number;
  duplicate_check_status: "pending" | "no_match" | "possible_duplicate" | "duplicate" | "needs_review";
  lead_status:
    | "raw"
    | "analyzing"
    | "review"
    | "qualified"
    | "rejected"
    | "synced"
    | "raw_lead"
    | "enriched_lead"
    | "qualified_lead"
    | "synced_to_hubspot"
    | "deal_created"
    | "customer"
    | "repeat_customer"
    | "disqualified";
  disqualification_reason?: string;
  duplicate_of_id?: Nullable<ID>;
  human_approval_required: boolean;
  risk_level: RiskLevel;
  created_at: DateTimeString;
  updated_at: DateTimeString;
}

export interface Customer {
  id: ID;
  business_unit_id: ID;
  client_id: Nullable<ID>;
  lead_id: Nullable<ID>;
  customer_name: string;
  company_name: Nullable<string>;
  email: Nullable<string>;
  hubspot_contact_id: Nullable<ID>;
  hubspot_company_id: Nullable<ID>;
  customer_status: "prospect" | "active" | "inactive";
  created_at: DateTimeString;
}

export interface LeadInboxItem {
  id: ID;
  lead_id: ID;
  inbox_status: "new" | "duplicate_check" | "ai_analysis" | "needs_review" | "qualified" | "rejected" | "queued_for_sync";
  assigned_user_id: Nullable<ID>;
  assigned_agent_id: Nullable<ID>;
  recommended_action: string;
  human_approval_required: boolean;
  created_at: DateTimeString;
  updated_at: DateTimeString;
}

export interface MailAccount {
  id: ID;
  account_name: string;
  provider: "gmail" | "outlook" | "imap";
  email_address: string;
  owner_type: "internal" | "client";
  owner_id: ID;
  business_unit_id: ID;
  client_id: Nullable<ID>;
  oauth_status: "mock_connected" | "disconnected" | "expired" | "needs_auth";
  sync_status: "mock_idle" | "mock_syncing" | "paused" | "error";
  sync_frequency_minutes: number;
  last_sync_at: Nullable<DateTimeString>;
}

export type MailAccountProvider = "gmail" | "outlook" | "imap" | "mock";
export type MailReadOnlyStatus = "not_fetched" | "ready" | "fetched" | "blocked" | "failed";

export interface MailAccountProfile {
  id: ID;
  account_name: string;
  provider: MailAccountProvider;
  email_address: string;
  owner_type: "internal" | "client";
  owner_id: ID;
  business_unit_id: ID;
  client_id: Nullable<ID>;
  read_only_enabled: boolean;
  send_enabled: false;
  real_send_enabled: false;
  oauth_status: "mock_connected" | "disconnected" | "expired" | "needs_auth";
  sync_status: "mock_idle" | "mock_syncing" | "paused" | "error";
  sync_frequency_minutes: number;
  last_fetch_at: Nullable<DateTimeString>;
  last_fetch_status: MailReadOnlyStatus;
  notes: string;
  status: "active" | "inactive" | "unavailable";
  created_at: DateTimeString;
  updated_at: DateTimeString;
}

export interface MailFetchLog {
  id: ID;
  account_id: ID;
  account_name: string;
  provider: MailAccountProvider;
  email_address: string;
  fetch_status: "success" | "blocked" | "failed";
  fetched_count: number;
  saved_count: number;
  duplicate_count: number;
  read_only: true;
  send_enabled: false;
  real_send_enabled: false;
  reason?: string;
  error_message?: string;
  created_at: DateTimeString;
}

export interface MailMessageFetchResult {
  message_id: ID;
  thread_id: ID;
  from_email: string;
  to_emails: string[];
  subject: string;
  body_preview: string;
  received_at: DateTimeString;
  matched_keywords: string[];
  risk_level: RiskLevel;
  human_approval_required: boolean;
  dedupe_status?: "new" | "duplicate";
}

export interface MailDedupeResult {
  unique_messages: MailMessageFetchResult[];
  duplicate_messages: MailMessageFetchResult[];
  duplicate_count: number;
  saved_count: number;
}

export interface AutomationAgent {
  id: ID;
  agent_name: string;
  agent_type: "openclaw" | "other";
  workspace_path: string;
  capabilities: string[];
  status: "online" | "offline" | "paused" | "error";
  business_unit_id: ID;
  client_id: Nullable<ID>;
  last_seen_at: Nullable<DateTimeString>;
}

export interface AutomationTask {
  id: ID;
  task_type:
    | "email_analysis"
    | "reply_draft"
    | "lead_enrichment"
    | "customer_research"
    | "hubspot_sync_review"
    | "social_lead_capture"
    | "weekly_report"
    | "whatsapp_followup"
    | "lead_research"
    | "email_classification"
    | "draft_reply"
    | "social_signal_collection"
    | "company_enrichment"
    | "dedupe_review"
    | "human_approval"
    | "hubspot_sync_preparation"
    | "follow_up";
  task_status:
    | "pending"
    | "created"
    | "assigned"
    | "running"
    | "waiting_for_approval"
    | "completed"
    | "failed"
    | "cancelled"
    | "retrying";
  assigned_agent_id: Nullable<ID>;
  source_type: string;
  source_account_id: Nullable<ID>;
  customer_id: Nullable<ID>;
  lead_id: Nullable<ID>;
  email_message_id: Nullable<ID>;
  priority: "low" | "normal" | "high" | "urgent";
  risk_level: RiskLevel;
  payload_json: Record<string, unknown>;
  result_json: Nullable<Record<string, unknown>>;
  error_message: Nullable<string>;
  human_approval_required: boolean;
  created_at: DateTimeString;
  started_at: Nullable<DateTimeString>;
  completed_at: Nullable<DateTimeString>;
}

export interface AgentRoutingPolicy {
  id: ID;
  policy_name: string;
  task_type: AutomationTask["task_type"];
  preferred_agent_name: string;
  fallback_agent_names: string[];
  business_unit_id: Nullable<ID>;
  client_id: Nullable<ID>;
  priority: AutomationTask["priority"] | "any";
  risk_level_limit: RiskLevel;
  allow_high_risk_auto_execute: boolean;
  requires_human_approval: boolean;
  status: "active" | "inactive";
  created_at: DateTimeString;
  updated_at: DateTimeString;
}

export interface EmailMessage {
  id: ID;
  mail_account_id: ID;
  business_unit_id: ID;
  client_id: Nullable<ID>;
  thread_id: ID;
  provider_message_id: ID;
  direction: "inbound" | "outbound_draft";
  from_email: string;
  to_emails: string[];
  subject: string;
  body_preview: string;
  matched_lead_id: Nullable<ID>;
  risk_level: RiskLevel;
  risk_flags: string[];
  human_approval_required: boolean;
  sync_status: "mock_imported" | "ignored" | "needs_review";
  received_at: DateTimeString;
}

export interface EmailIntakeRule {
  id: ID;
  rule_name: string;
  rule_type: "keyword" | "sender" | "domain" | "subject" | "body" | "provider" | "account";
  keywords: string[];
  sender_email: Nullable<string>;
  sender_domain: Nullable<string>;
  target_lead_status: Lead["lead_status"];
  target_task_type: AutomationTask["task_type"];
  risk_level: RiskLevel;
  human_approval_required: boolean;
  status: "active" | "inactive";
  business_unit_id: Nullable<ID>;
  client_id: Nullable<ID>;
  created_at: DateTimeString;
  updated_at: DateTimeString;
}

export interface EmailIntakeMatchResult {
  email_message_id: ID;
  matched: boolean;
  matched_rule_id: Nullable<ID>;
  matched_rule_name: Nullable<string>;
  matched_keywords: string[];
  risk_level: RiskLevel;
  human_approval_required: boolean;
  target_task_type: AutomationTask["task_type"];
  priority: AutomationTask["priority"];
  reason: string;
}

export interface CustomerCandidate {
  id: ID;
  source_email_message_id: ID;
  email_address: string;
  company_name: Nullable<string>;
  contact_name: string;
  sender_domain: string;
  source_account_id: ID;
  source_platform: SourcePlatform;
  confidence_score: number;
  lead_quality: "low" | "medium" | "high";
  duplicate_check_status: Lead["duplicate_check_status"];
  status: "new" | "linked_to_lead" | "duplicate" | "dismissed";
  created_at: DateTimeString;
}

export interface EmailToLeadMappingResult {
  email_message_id: ID;
  customer_candidate_id: Nullable<ID>;
  lead_id: Nullable<ID>;
  lead_inbox_item_id: Nullable<ID>;
  automation_task_id: Nullable<ID>;
  matched_rule_id: Nullable<ID>;
  matched_keywords: string[];
  risk_level: RiskLevel;
  human_approval_required: boolean;
  status: "mapped" | "blocked" | "failed" | "no_rule_matched";
  reason?: string;
}

export interface EmailIntakeProcessingLog {
  id: ID;
  email_message_id: ID;
  account_id: ID;
  matched_rule_id: Nullable<ID>;
  lead_inbox_item_id: Nullable<ID>;
  automation_task_id: Nullable<ID>;
  customer_candidate_id: Nullable<ID>;
  status: "mapped" | "blocked" | "failed" | "no_rule_matched";
  reason?: string;
  risk_level: RiskLevel;
  human_approval_required: boolean;
  created_at: DateTimeString;
}

export type EmailAnalysisSummary = string;
export type EmailAnalysisSuggestedAction =
  | "create_reply_draft"
  | "create_follow_up"
  | "human_review"
  | "route_to_sales"
  | "route_to_support";
export type EmailReplyDraftSource = "email_analysis";
export interface EmailFollowUpRecommendation {
  due_in_days: number;
  reason: string;
  priority: FollowUpTask["task_status"] | "high" | "normal";
}

export interface EmailAnalysisResult {
  id: ID;
  email_message_id: ID;
  lead_inbox_item_id: Nullable<ID>;
  automation_task_id: ID;
  agent_name: string;
  analysis_status: "pending" | "dry_run_completed" | "completed" | "blocked" | "failed";
  summary: EmailAnalysisSummary;
  category: "sales_inquiry" | "order_signal" | "complaint" | "shipping_issue" | "sample_follow_up" | "general";
  urgency: "low" | "normal" | "high" | "urgent";
  detected_intent: string;
  suggested_action: EmailAnalysisSuggestedAction;
  suggested_reply_language: "English" | "Chinese" | "Spanish" | "French" | "Other";
  risk_level: RiskLevel;
  human_approval_required: boolean;
  openclaw_result_id: Nullable<ID>;
  result_json: Record<string, unknown>;
  created_at: DateTimeString;
  updated_at: DateTimeString;
}

export interface EmailMonitorRule {
  id: ID;
  mail_account_id: ID;
  rule_name: string;
  match_terms: string[];
  risk_level: RiskLevel;
  human_approval_required: boolean;
  is_active: boolean;
}

export interface AIAnalysisResult {
  id: ID;
  lead_id: Nullable<ID>;
  email_message_id: Nullable<ID>;
  analysis_type: "lead_score" | "email_classification" | "risk_review" | "draft_support";
  summary: string;
  confidence_score: number;
  risk_level: RiskLevel;
  risk_flags: string[];
  recommended_action: string;
  created_at: DateTimeString;
}

export interface AIReplyDraft {
  id: ID;
  email_message_id: ID;
  lead_id: Nullable<ID>;
  draft_status:
    | "pending_review"
    | "approved"
    | "rejected"
    | "needs_revision"
    | "approved_for_manual_send"
    | "ready_to_send_mock_only"
    | "sent"
    | "real_sent";
  subject: string;
  body: string;
  risk_level: RiskLevel;
  risk_flags: string[];
  human_approval_required: boolean;
  created_by_type: "agent" | "system";
  created_by_id: ID;
  created_at: DateTimeString;
}

export interface FollowUpTask {
  id: ID;
  lead_id: Nullable<ID>;
  customer_id: Nullable<ID>;
  assigned_user_id: Nullable<ID>;
  task_title: string;
  task_status: "open" | "rescheduled" | "in_progress" | "completed" | "cancelled";
  due_at: Nullable<DateTimeString>;
  created_at: DateTimeString;
}

export interface OrderSignal {
  id: ID;
  lead_id: Nullable<ID>;
  email_message_id: Nullable<ID>;
  signal_type: "pricing" | "discount" | "inventory" | "payment" | "refund" | "replacement" | "complaint" | "legal_risk" | "order_intent";
  risk_level: RiskLevel;
  human_approval_required: boolean;
  summary: string;
  created_at: DateTimeString;
}

export interface HubSpotSyncLog {
  id: ID;
  lead_id: Nullable<ID>;
  customer_id: Nullable<ID>;
  hubspot_object_type: "Contact" | "Company" | "Deal" | "Task" | "Note";
  operation: "create" | "update";
  sync_status:
    | "queued"
    | "ready"
    | "mock_blocked"
    | "pending"
    | "needs_approval"
    | "approved"
    | "syncing"
    | "synced"
    | "failed"
    | "skipped"
    | "retrying";
  payload_json: Record<string, unknown>;
  response_json: Nullable<Record<string, unknown>>;
  blocked_reason?: string;
  human_approval_required: boolean;
  created_at: DateTimeString;
  synced_at: Nullable<DateTimeString>;
}

export type EmailApprovalStatus = "pending_review" | "needs_revision" | "approved_for_manual_send" | "skipped" | "blocked";
export type HubSpotManualHandoffStatus = "pending" | "copied" | "manually_entered" | "skipped";
export type ManualHandoffCopyBlockType = "contact" | "company" | "note" | "task" | "deal";

export interface EmailApprovalWorkspaceItem {
  id: ID;
  source_email_message_id: ID;
  lead_inbox_item_id: Nullable<ID>;
  customer_candidate_id: Nullable<ID>;
  email_analysis_result_id: ID;
  ai_reply_draft_id: Nullable<ID>;
  follow_up_task_id: Nullable<ID>;
  risk_level: RiskLevel;
  human_approval_required: boolean;
  approval_status: EmailApprovalStatus;
  reviewer_notes: Nullable<string>;
  created_at: DateTimeString;
  updated_at: DateTimeString;
}

export interface ManualHandoffCopyBlock {
  id: ID;
  block_type: ManualHandoffCopyBlockType;
  title: string;
  body: string;
  copied_at: Nullable<DateTimeString>;
}

export interface HubSpotManualHandoffCard {
  id: ID;
  workspace_item_id: ID;
  contact_name: string;
  contact_email: string;
  company_name: Nullable<string>;
  website: Nullable<string>;
  source: string;
  lead_summary: string;
  suggested_note: string;
  suggested_task: string;
  suggested_deal_name: string;
  suggested_follow_up_date: Nullable<DateTimeString>;
  risk_level: RiskLevel;
  status: HubSpotManualHandoffStatus;
  manually_entered_at: Nullable<DateTimeString>;
  skipped_reason?: string;
  copy_blocks: ManualHandoffCopyBlock[];
  created_at: DateTimeString;
}

export type ManualEmailSendStatus =
  | "not_ready"
  | "ready_for_manual_send"
  | "copied"
  | "exported"
  | "manually_sent"
  | "skipped"
  | "blocked";

export interface EmailDraftCopyBlock {
  id: ID;
  block_type: "subject" | "body" | "to" | "cc" | "full_draft";
  title: string;
  body: string;
  copied_at: Nullable<DateTimeString>;
}

export interface EmailDraftExportBlock {
  id: ID;
  export_type: "plain_text" | "markdown";
  file_name: string;
  content: string;
  exported_at: Nullable<DateTimeString>;
}

export interface ManualEmailSendRecord {
  id: ID;
  workspace_item_id: ID;
  draft_id: ID;
  email_message_id: ID;
  to_email: string;
  cc: string[];
  subject: string;
  body: string;
  send_status: ManualEmailSendStatus;
  manually_sent_at: Nullable<DateTimeString>;
  sent_by_user: Nullable<ID>;
  follow_up_task_id: Nullable<ID>;
  notes: Nullable<string>;
  copy_blocks: EmailDraftCopyBlock[];
  export_blocks: EmailDraftExportBlock[];
  created_at: DateTimeString;
  updated_at: DateTimeString;
}

export interface ActivityTimelineItem {
  id: ID;
  entity_type: "lead" | "customer" | "email_message" | "automation_task" | "agent_routing_policy" | "ai_draft" | "hubspot_sync" | "system";
  entity_id: ID;
  entity_label?: string;
  event_type: string;
  actor_type: "human" | "user" | "agent" | "system" | "adapter" | "mock_connector";
  actor_id: ID;
  summary: string;
  action?: string;
  result?: "allowed" | "success" | "blocked" | "failed" | "info";
  reason?: string;
  blockedBy?: BlockedBy;
  riskLevel?: RiskLevel;
  requiresHumanApproval?: boolean;
  agent_name?: string;
  policy_id?: Nullable<ID>;
  task_id?: Nullable<ID>;
  lead_id?: Nullable<ID>;
  customer_id?: Nullable<ID>;
  email_message_id?: Nullable<ID>;
  draft_id?: Nullable<ID>;
  sync_log_id?: Nullable<ID>;
  metadata_json?: Record<string, unknown>;
  created_at: DateTimeString;
}

export interface ActivityTimelineFilter {
  action?: string;
  entity_type?: ActivityTimelineItem["entity_type"];
  result?: ActivityTimelineItem["result"];
  blockedBy?: BlockedBy;
  riskLevel?: RiskLevel;
  requiresHumanApproval?: boolean;
  actor_type?: ActivityTimelineItem["actor_type"];
  agent_name?: string;
  policy_id?: ID;
  task_id?: ID;
  lead_id?: ID;
  customer_id?: ID;
  date_from?: DateTimeString;
  date_to?: DateTimeString;
  search?: string;
}

export interface ActivityTimelineSummary {
  total: number;
  success_count: number;
  blocked_count: number;
  failed_count: number;
  high_risk_count: number;
  human_approval_count: number;
  by_entity_type: Record<string, number>;
  by_blockedBy: Record<string, number>;
  by_actor_type: Record<string, number>;
}

export type IntegrationMode = "mock" | "disabled" | "dry_run";
export type IntegrationStatus = "available" | "disabled" | "blocked" | "mock_only";

export interface IntegrationHealthItem {
  id: ID;
  integration_name: string;
  provider: "gmail" | "outlook" | "imap" | "hubspot" | "openclaw" | "social" | "database";
  mode: IntegrationMode;
  status: IntegrationStatus;
  can_read: boolean;
  can_write: boolean;
  reason: string;
  last_checked_at: DateTimeString;
}

export interface MockBoundaryStatus {
  external_apis_disabled: boolean;
  database_writes_disabled: boolean;
  automatic_email_sending_disabled: boolean;
  hubspot_writes_blocked: boolean;
  openclaw_real_execution_blocked: boolean;
  social_apis_disabled: boolean;
}

export interface AdapterMode {
  adapter_name: string;
  integration_type: IntegrationHealthItem["provider"];
  mode: IntegrationMode;
  is_mock: boolean;
  supports_dry_run: boolean;
  real_writes_enabled: boolean;
}

export interface FeatureFlagStatus {
  flag_name: string;
  enabled: boolean;
  category: "real_integration" | "mock_boundary" | "dry_run";
  description: string;
}

export interface AdapterModeStatus extends AdapterMode {
  factory_source: "adapter_factory";
}

export interface RepositoryModeStatus {
  repository_name: string;
  mode: "mock" | "dry_run" | "real_disabled";
  is_mock_backed: boolean;
  database_persistence_enabled: boolean;
  real_external_operations_enabled: boolean;
}

export interface SystemHealthStatus {
  environment_mode: "mock" | "dry_run" | "real_disabled";
  repository_mode: RepositoryModeStatus;
  adapter_modes: AdapterModeStatus[];
  feature_flags: FeatureFlagStatus[];
  integration_health: IntegrationHealthItem[];
  mock_boundary_status: MockBoundaryStatus;
  real_operations_enabled: boolean;
  database_persistence_enabled: boolean;
  email_send_enabled: boolean;
  hubspot_sync_enabled: boolean;
  openclaw_execution_enabled: boolean;
  mail_read_only_enabled?: boolean;
  active_read_only_mail_account_count?: number;
  last_mail_fetch_status?: Nullable<string>;
  openclaw_cli_dry_run_status: import("./openClawContract").OpenClawCliDryRunStatus;
  last_openclaw_dry_run_at: Nullable<DateTimeString>;
  last_openclaw_dry_run_result: Nullable<string>;
  last_openclaw_safety_check_passed: Nullable<boolean>;
  generated_at: DateTimeString;
}

export interface AutomationHubData {
  business_units: BusinessUnit[];
  clients: Client[];
  leads: Lead[];
  customers: Customer[];
  lead_inbox: LeadInboxItem[];
  mail_accounts: MailAccount[];
  mail_account_profiles: MailAccountProfile[];
  mail_fetch_logs: MailFetchLog[];
  email_intake_rules: EmailIntakeRule[];
  customer_candidates: CustomerCandidate[];
  email_intake_processing_logs: EmailIntakeProcessingLog[];
  email_analysis_results: EmailAnalysisResult[];
  email_approval_workspace_items: EmailApprovalWorkspaceItem[];
  hubspot_manual_handoff_cards: HubSpotManualHandoffCard[];
  manual_email_send_records: ManualEmailSendRecord[];
  automation_agents: AutomationAgent[];
  agent_routing_policies: AgentRoutingPolicy[];
  automation_tasks: AutomationTask[];
  email_messages: EmailMessage[];
  email_monitor_rules: EmailMonitorRule[];
  ai_analysis_results: AIAnalysisResult[];
  ai_reply_drafts: AIReplyDraft[];
  follow_up_tasks: FollowUpTask[];
  order_signals: OrderSignal[];
  hubspot_sync_logs: HubSpotSyncLog[];
  openclaw_environment_profiles: import("./openClawContract").OpenClawEnvironmentProfile[];
  openclaw_detection_audit_records: import("./openClawContract").OpenClawDetectionAuditRecord[];
  openclaw_dry_run_audit_records: import("./openClawContract").OpenClawDryRunAuditRecord[];
  activity_timeline: ActivityTimelineItem[];
}
