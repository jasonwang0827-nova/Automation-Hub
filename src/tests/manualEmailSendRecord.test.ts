import { describe, expect, it } from "vitest";
import { createLowRiskApprovalScenario } from "./emailApprovalTestHelpers";

describe("manual email send record", () => {
  it("approved_for_manual_send item can create ManualEmailSendRecord", () => {
    const { service, workspace } = createLowRiskApprovalScenario();
    service.approveDraftForManualSend(workspace.entity!.id);
    const record = service.prepareManualEmailSend(workspace.entity!.id);

    expect(record.status).toBe("success");
    expect(record.entity?.send_status).toBe("ready_for_manual_send");
    expect(record.entity?.to_email).toContain("@");
    expect(record.entity?.subject).toContain("Re:");
  });
});
