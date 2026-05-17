import { describe, expect, it } from "vitest";
import { createApprovalScenario, createLowRiskApprovalScenario } from "./emailApprovalTestHelpers";

describe("manual email send safety", () => {
  it("pending_review item cannot create send record", () => {
    const { service, workspace } = createLowRiskApprovalScenario();
    const result = service.prepareManualEmailSend(workspace.entity!.id);

    expect(result.status).toBe("blocked");
    expect(result.reason).toContain("approved_for_manual_send");
  });

  it("high-risk blocked item cannot create send record", () => {
    const { service, workspace } = createApprovalScenario();
    const approve = service.approveDraftForManualSend(workspace.entity!.id);
    const result = service.prepareManualEmailSend(workspace.entity!.id);

    expect(approve.status).toBe("blocked");
    expect(result.status).toBe("blocked");
    expect(result.timelineItem?.metadata_json?.real_email_sent).toBe(false);
  });

  it("marked sent only updates local state and keeps real_email_sent=false", () => {
    const { service, workspace } = createLowRiskApprovalScenario();
    service.approveDraftForManualSend(workspace.entity!.id);
    const record = service.prepareManualEmailSend(workspace.entity!.id).entity!;
    const sent = service.markManualEmailSent(record.id);

    expect(sent.entity?.send_status).toBe("manually_sent");
    expect(sent.entity?.manually_sent_at).toBeTruthy();
    expect(sent.timelineItem?.metadata_json?.real_email_sent).toBe(false);
  });
});
