import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";

export function createApprovalScenario(emailId = "email-gmail-high-risk-001") {
  const repository = createMockAutomationHubRepository();
  const service = createEmailIntelligenceService(repository);
  const mapped = service.mapEmailToLeadInbox(emailId);
  const taskId = mapped.entity!.automation_task_id!;
  const analysis = service.processEmailAnalysisTaskEndToEnd(taskId, "profile-nova-local");
  const workspace = service.createApprovalWorkspaceItemFromAnalysis(analysis.entity!.id);

  return {
    repository,
    service,
    mapped,
    analysis,
    workspace
  };
}

export function createLowRiskApprovalScenario() {
  const repository = createMockAutomationHubRepository();
  const message = repository.getEmailMessages().find((item) => item.id === "email-gmail-high-risk-001")!;
  message.subject = "Wholesale quote request";
  message.body_preview = "Please send wholesale catalog and quote information.";
  message.risk_level = "low";
  message.risk_flags = [];
  message.human_approval_required = false;
  const service = createEmailIntelligenceService(repository);
  const mapped = service.mapEmailToLeadInbox(message.id);
  const taskId = mapped.entity!.automation_task_id!;
  const analysis = service.processEmailAnalysisTaskEndToEnd(taskId, "profile-nova-local");
  const workspace = service.createApprovalWorkspaceItemFromAnalysis(analysis.entity!.id);

  return {
    repository,
    service,
    mapped,
    analysis,
    workspace
  };
}
