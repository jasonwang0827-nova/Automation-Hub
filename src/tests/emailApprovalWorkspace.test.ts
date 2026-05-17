import { describe, expect, it } from "vitest";
import { createApprovalScenario } from "./emailApprovalTestHelpers";

describe("email approval workspace", () => {
  it("analysis can create an EmailApprovalWorkspaceItem", () => {
    const { workspace } = createApprovalScenario();

    expect(workspace.status).toBe("success");
    expect(workspace.entity?.approval_status).toBe("pending_review");
    expect(workspace.entity?.source_email_message_id).toBe("email-gmail-high-risk-001");
  });

  it("workspace item can link source email, analysis, draft, and follow-up", () => {
    const { repository, workspace } = createApprovalScenario();
    const item = workspace.entity!;

    expect(repository.getEmailMessages().some((message) => message.id === item.source_email_message_id)).toBe(true);
    expect(repository.getEmailAnalysisResult(item.email_analysis_result_id)).toBeTruthy();
    expect(repository.getAIReplyDrafts().some((draft) => draft.id === item.ai_reply_draft_id)).toBe(true);
    expect(repository.getFollowUpTasks().some((task) => task.id === item.follow_up_task_id)).toBe(true);
  });
});
