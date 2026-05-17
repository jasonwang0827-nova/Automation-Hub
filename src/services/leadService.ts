import { mockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import type { AutomationHubRepository } from "../repositories/types";
import type { FollowUpTask, HubSpotSyncLog, Lead, LeadInboxItem } from "../types/domain";
import type { MutationResult } from "../types/mutation";

export interface LeadService {
  getLeads(): Lead[];
  getLeadInboxItems(): LeadInboxItem[];
  getQualifiedLeads(): Lead[];
  reviewLead(leadId: string): MutationResult<Lead>;
  approveLead(leadId: string): MutationResult<Lead>;
  disqualifyLead(leadId: string, reason: string): MutationResult<Lead>;
  qualifyLead(leadId: string): MutationResult<Lead>;
  sendLeadToHubSpotQueue(leadId: string): MutationResult<HubSpotSyncLog>;
  createFollowUpFromLead(leadId: string): MutationResult<FollowUpTask>;
  completeFollowUp(taskId: string): MutationResult<FollowUpTask>;
}

export function createLeadService(repository: AutomationHubRepository = mockAutomationHubRepository): LeadService {
  return {
    getLeads: () => repository.getLeads(),
    getLeadInboxItems: () => repository.getLeadInboxItems(),
    getQualifiedLeads: () => repository.getQualifiedLeads(),
    reviewLead: (leadId) => {
      const lead = repository.getLeads().find((item) => item.id === leadId);
      if (!lead) throw new Error(`Lead not found: ${leadId}`);
      repository.addActivityTimelineItem({
        entity_type: "lead",
        entity_id: leadId,
        event_type: "lead_reviewed",
        actor_type: "human",
        actor_id: "mock-user",
        summary: `Lead ${leadId} reviewed.`
      });
      return {
        status: "success",
        allowed: true,
        entity: lead
      };
    },
    approveLead: repository.approveLead,
    disqualifyLead: repository.disqualifyLead,
    qualifyLead: repository.qualifyLead,
    sendLeadToHubSpotQueue: repository.moveLeadToHubSpotSyncQueue,
    createFollowUpFromLead: (leadId) => {
      const lead = repository.getLeads().find((item) => item.id === leadId);
      if (!lead) throw new Error(`Lead not found: ${leadId}`);
      return repository.createFollowUpTask({
        lead_id: lead.id,
        customer_id: repository.getCustomers().find((customer) => customer.lead_id === lead.id)?.id ?? null,
        assigned_user_id: "mock-user",
        task_title: `跟进 ${lead.lead_name}`,
        due_at: null
      });
    },
    completeFollowUp: repository.completeFollowUpTask
  };
}

export const leadService = createLeadService();

export const getLeads = leadService.getLeads;
export const getLeadInboxItems = leadService.getLeadInboxItems;
export const getQualifiedLeads = leadService.getQualifiedLeads;
