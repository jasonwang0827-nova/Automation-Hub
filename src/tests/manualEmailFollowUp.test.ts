import { describe, expect, it } from "vitest";
import { createLowRiskApprovalScenario } from "./emailApprovalTestHelpers";

describe("manual email follow-up", () => {
  it("markEmailManuallySent writes Activity Timeline", () => {
    const { service, workspace, repository } = createLowRiskApprovalScenario();
    service.approveDraftForManualSend(workspace.entity!.id);
    const record = service.prepareManualEmailSend(workspace.entity!.id).entity!;
    service.markManualEmailSent(record.id);

    expect(repository.getActivityTimelineItems({ action: "manual_email_marked_sent" }).length).toBe(1);
  });

  it("markEmailManuallySent后可创建 follow-up task", () => {
    const { service, workspace } = createLowRiskApprovalScenario();
    service.approveDraftForManualSend(workspace.entity!.id);
    const record = service.prepareManualEmailSend(workspace.entity!.id).entity!;
    service.markManualEmailSent(record.id);
    const followUp = service.createPostSendFollowUp(record.id);

    expect(followUp.status).toBe("success");
    expect(followUp.entity?.task_status).toBe("open");
  });
});
