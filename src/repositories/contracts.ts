import type {
  AutomationHubAuditRepository,
  AutomationHubIntegrationRepository,
  AutomationHubMutationRepository,
  AutomationHubQueryRepository,
  AutomationHubReadRepository,
  AutomationHubRepository
} from "./types";

export interface RepositoryContractRequirement {
  id: string;
  description: string;
  mandatory: true;
}

export const repositoryContractRequirements = [
  {
    id: "mutation-result",
    description: "Every repository mutation must return MutationResult<T>.",
    mandatory: true
  },
  {
    id: "workflow-guard",
    description: "Every state-changing mutation must pass through the appropriate workflow guard before mutating state.",
    mandatory: true
  },
  {
    id: "blocked-activity-timeline",
    description: "Every blocked mutation must write an Activity Timeline entry with reason and blockedBy.",
    mandatory: true
  },
  {
    id: "high-risk-human-approval",
    description: "High-risk blocked mutations must return requiresHumanApproval=true.",
    mandatory: true
  },
  {
    id: "no-direct-email-send",
    description: "A repository must not directly send external email or social messages.",
    mandatory: true
  },
  {
    id: "no-direct-openclaw-hubspot",
    description: "A repository must not let OpenClaw update HubSpot outside Automation Hub sync rules.",
    mandatory: true
  },
  {
    id: "hubspot-sync-boundary",
    description: "HubSpot writes must pass through HubSpot Sync Queue and HubSpot adapter boundary.",
    mandatory: true
  }
] as const satisfies readonly RepositoryContractRequirement[];

export type AutomationHubRepositoryContract = AutomationHubRepository;
export type AutomationHubReadRepositoryContract = AutomationHubReadRepository;
export type AutomationHubMutationRepositoryContract = AutomationHubMutationRepository;
export type AutomationHubAuditRepositoryContract = AutomationHubAuditRepository;
export type AutomationHubQueryRepositoryContract = AutomationHubQueryRepository;
export type AutomationHubIntegrationRepositoryContract = AutomationHubIntegrationRepository;

export function getRepositoryContractRequirements(): readonly RepositoryContractRequirement[] {
  return repositoryContractRequirements;
}

export const repositoryCapabilityContracts = [
  {
    id: "read",
    description: "Read repository can only expose baseline Automation Hub data reads."
  },
  {
    id: "mutation",
    description: "Mutation repository owns state changes and every mutation must return MutationResult<T>."
  },
  {
    id: "audit",
    description: "Audit repository owns Activity Timeline writes, filtered timeline reads, and summaries."
  },
  {
    id: "query",
    description: "Query repository owns derived filters such as pending drafts, high-risk items, and pending HubSpot sync items."
  },
  {
    id: "integration",
    description: "Integration repository reports mock, disabled, and dry-run boundary status without external side effects."
  }
] as const;
