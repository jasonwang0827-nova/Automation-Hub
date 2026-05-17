# Repository Contracts

## Purpose

Repository contracts define how Automation Hub data access must behave when the current mock repository is eventually replaced by a real repository.

This phase does not implement a real database repository.

## Required Contract

Every repository implementation must satisfy the composed `AutomationHubRepository` type and the contract requirements in `src/repositories/contracts.ts`.

`AutomationHubRepository` is now composed from capability interfaces:

- `AutomationHubReadRepository`
- `AutomationHubMutationRepository`
- `AutomationHubAuditRepository`
- `AutomationHubQueryRepository`
- `AutomationHubIntegrationRepository`

This split prepares the system for future real database repositories, dry-run repositories, and API-backed adapters without changing service logic.

## Environment Mode and Repository Factory

Repositories are created through `src/repositories/factory.ts`.

Supported environment modes:
- `mock`: returns the mock Automation Hub repository.
- `dry_run`: returns a mock-backed repository with dry-run boundary metadata.
- `real_disabled`: returns a mock-backed repository with real integrations reported as disabled.

There is no real database repository in the current phase.

The repository factory must preserve:
- `AutomationHubRepository` compatibility.
- Workflow guard enforcement.
- `MutationResult<T>` mutation returns.
- Activity Timeline writes for blocked operations.
- Integration boundary reporting for mock, disabled, and dry-run modes.

The factory must not enable real database persistence or external API calls.

## Capability Interfaces

### Read Repository

`AutomationHubReadRepository` is read-only. It exposes baseline data reads for:

- Business units and clients
- Leads and customers
- Lead Inbox items
- Mail accounts
- Automation agents and routing policies
- Automation tasks
- Email messages and monitor rules
- AI analysis results and reply drafts
- Follow-up tasks and order signals
- HubSpot sync logs

Read repository methods must not mutate state or call external systems.

### Mutation Repository

`AutomationHubMutationRepository` owns state changes for:

- Lead review, qualification, duplicate marking, and HubSpot queue movement
- AI draft approval, rejection, edits, and review states
- Automation task assignment, running, completion, and failure
- Follow-up task creation, completion, and rescheduling
- HubSpot sync queue transitions
- Agent routing policy management

All mutation methods must return `MutationResult<T>`.

### Audit Repository

`AutomationHubAuditRepository` owns:

- `addActivityTimelineItem`
- `getActivityTimelineItems`
- `getActivityTimelineSummary`

Blocked operations must still write Activity Timeline entries with reason, blockedBy, and related entity metadata.

### Query Repository

`AutomationHubQueryRepository` owns derived reads and complex filters, including:

- Qualified leads
- Pending review drafts
- Blocked tasks
- High-risk items
- Pending HubSpot sync items
- Open follow-up tasks

Query methods may compose read data, but must not mutate state or call external systems.

### Integration Repository

`AutomationHubIntegrationRepository` only reports integration boundary status:

- `getIntegrationHealth`
- `getMockBoundaryStatus`
- `getAdapterModes`

It must not execute real external operations. In the current phase it reports Gmail, Outlook, IMAP, HubSpot, OpenClaw, social platforms, and database as mock, disabled, or dry-run.

## Mutation Result Rule

All repository mutations must return `MutationResult<T>`.

Required behavior:
- Success returns `status: "success"` and `allowed: true`.
- Guard-blocked operations return `status: "blocked"` and `allowed: false`.
- Runtime failures return `status: "failed"` and `allowed: false`.
- Blocked operations must include a `reason`.
- High-risk blocked operations must include `requiresHumanApproval: true`.
- Key success and blocked operations should return the related `timelineItem`.

## Workflow Guard Rule

Every state-changing mutation must call the relevant workflow guard before changing state.

Repository code must not scatter lifecycle or safety rules across UI handlers, page components, or ad hoc service logic.

## Activity Timeline Rule

Blocked mutations must write an Activity Timeline record containing:
- `action`
- `entity_type`
- `entity_id`
- `result: "blocked"`
- `reason`
- `blockedBy`
- `created_at`

## Safety Boundary

Repository implementations must not:
- Directly send email or social messages.
- Bypass human approval for pricing, discount, inventory, payment, refund, replacement, complaint, or legal-risk content.
- Let OpenClaw directly update HubSpot.
- Write HubSpot records outside the HubSpot Sync Queue and HubSpot adapter boundary.
- Treat HubSpot as the only source of leads or customers.
- Assume a single mailbox or a single OpenClaw agent.

## Real Repository Requirements

A future real repository may persist data to a database, but it must preserve:
- Multi-source lead metadata.
- `business_unit_id` and optional `client_id` scoping.
- Multi-mailbox account ownership.
- Multi-agent task routing state.
- Guarded state transitions.
- Activity Timeline auditability.
- Mock or dry-run behavior in non-production environments.

Real repositories must not:
- Directly send email.
- Let OpenClaw directly update HubSpot.
- Bypass HubSpot Sync Queue for HubSpot writes.
- Bypass workflow guards or safety rules.
