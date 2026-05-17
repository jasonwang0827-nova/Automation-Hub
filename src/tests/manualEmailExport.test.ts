import { describe, expect, it } from "vitest";
import { createLowRiskApprovalScenario } from "./emailApprovalTestHelpers";

describe("manual email copy and export", () => {
  it("copy draft does not send email", () => {
    const { service, workspace } = createLowRiskApprovalScenario();
    service.approveDraftForManualSend(workspace.entity!.id);
    const record = service.prepareManualEmailSend(workspace.entity!.id).entity!;
    const copied = service.copyManualEmailDraft(record.id);

    expect(copied.entity?.send_status).toBe("copied");
    expect(copied.timelineItem?.metadata_json?.real_email_sent).toBe(false);
  });

  it("export draft does not send email", () => {
    const { service, workspace } = createLowRiskApprovalScenario();
    service.approveDraftForManualSend(workspace.entity!.id);
    const record = service.prepareManualEmailSend(workspace.entity!.id).entity!;
    const exported = service.exportManualEmailDraft(record.id);

    expect(exported.entity?.send_status).toBe("exported");
    expect(exported.entity?.export_blocks.every((block) => block.exported_at)).toBe(true);
    expect(exported.timelineItem?.metadata_json?.real_email_sent).toBe(false);
  });
});
