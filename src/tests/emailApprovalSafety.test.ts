import { describe, expect, it } from "vitest";
import { createApprovalScenario, createLowRiskApprovalScenario } from "./emailApprovalTestHelpers";

describe("email approval safety", () => {
  it("draft can be marked needs_revision", () => {
    const { service, workspace, repository } = createApprovalScenario();
    const result = service.requestDraftRevision(workspace.entity!.id, "Needs manual rewrite.");

    expect(result.entity?.approval_status).toBe("needs_revision");
    expect(repository.getAIReplyDrafts().find((draft) => draft.id === result.entity?.ai_reply_draft_id)?.draft_status).toBe("needs_revision");
  });

  it("normal-risk draft can be approved_for_manual_send", () => {
    const { service, workspace, repository } = createLowRiskApprovalScenario();
    const result = service.approveDraftForManualSend(workspace.entity!.id);
    const draft = repository.getAIReplyDrafts().find((item) => item.id === result.entity?.ai_reply_draft_id);

    expect(result.status).toBe("success");
    expect(result.entity?.approval_status).toBe("approved_for_manual_send");
    expect(draft?.draft_status).toBe("approved_for_manual_send");
  });

  it("high-risk draft cannot be directly approved_for_manual_send", () => {
    const { service, workspace } = createApprovalScenario();
    const result = service.approveDraftForManualSend(workspace.entity!.id);

    expect(result.status).toBe("blocked");
    expect(result.reason).toContain("高风险草稿不能直接批准");
    expect(result.requiresHumanApproval).toBe(true);
  });

  it("approved_for_manual_send does not become sent", () => {
    const { service, workspace, repository } = createLowRiskApprovalScenario();
    const result = service.approveDraftForManualSend(workspace.entity!.id);
    const draft = repository.getAIReplyDrafts().find((item) => item.id === result.entity?.ai_reply_draft_id);

    expect(draft?.draft_status).toBe("approved_for_manual_send");
    expect(draft?.draft_status).not.toBe("sent");
    expect(draft?.draft_status).not.toBe("real_sent");
  });
});
