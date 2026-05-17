import { describe, expect, it } from "vitest";
import { createApprovalScenario } from "./emailApprovalTestHelpers";

describe("HubSpot manual handoff", () => {
  it("can create a HubSpot Manual Handoff Card", () => {
    const { service, workspace } = createApprovalScenario();
    const card = service.prepareHubSpotManualHandoff(workspace.entity!.id);

    expect(card.status).toBe("success");
    expect(card.entity?.status).toBe("pending");
    expect(card.entity?.contact_email).toContain("@");
    expect(card.entity?.suggested_note).toContain("Source email");
  });

  it("markHubSpotHandoffManuallyEntered only updates local status and does not write HubSpot", () => {
    const { service, workspace, repository } = createApprovalScenario();
    const card = service.prepareHubSpotManualHandoff(workspace.entity!.id).entity!;
    const beforeSyncLogs = repository.getHubSpotSyncLogs().length;
    const result = service.markManualHandoffEntered(card.id);

    expect(result.entity?.status).toBe("manually_entered");
    expect(repository.getHubSpotSyncLogs().length).toBe(beforeSyncLogs);
    expect(result.timelineItem?.metadata_json?.hubspot_api_called).toBe(false);
  });

  it("approval and handoff actions write Activity Timeline", () => {
    const { service, workspace, repository } = createApprovalScenario();
    const card = service.prepareHubSpotManualHandoff(workspace.entity!.id).entity!;
    service.markManualHandoffEntered(card.id);

    expect(repository.getActivityTimelineItems({ action: "email_approval_workspace_item_created" }).length).toBeGreaterThan(0);
    expect(repository.getActivityTimelineItems({ action: "hubspot_manual_handoff_card_created" }).length).toBeGreaterThan(0);
    expect(repository.getActivityTimelineItems({ action: "hubspot_manual_handoff_marked_entered" }).length).toBeGreaterThan(0);
  });
});
