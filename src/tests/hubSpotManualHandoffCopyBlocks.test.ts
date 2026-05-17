import { describe, expect, it } from "vitest";
import { createApprovalScenario } from "./emailApprovalTestHelpers";

describe("HubSpot manual handoff copy blocks", () => {
  it("handoff card includes Contact, Company, Note, Task, and Deal copy blocks", () => {
    const { service, workspace } = createApprovalScenario();
    const card = service.prepareHubSpotManualHandoff(workspace.entity!.id).entity!;

    expect(card.copy_blocks.map((block) => block.block_type).sort()).toEqual(["company", "contact", "deal", "note", "task"]);
  });

  it("copy block actions update local copied state and Activity Timeline", () => {
    const { service, workspace, repository } = createApprovalScenario();
    const card = service.prepareHubSpotManualHandoff(workspace.entity!.id).entity!;
    const result = repository.markHubSpotHandoffCopyBlockCopied(card.id, "contact");

    expect(result.entity?.status).toBe("copied");
    expect(result.entity?.copy_blocks.find((block) => block.block_type === "contact")?.copied_at).toBeTruthy();
    expect(repository.getActivityTimelineItems({ action: "hubspot_manual_handoff_contact_copied" }).length).toBe(1);
  });
});
