import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { canTransitionDraft } from "../workflows/draftWorkflow";

describe("draft workflow", () => {
  it("blocks pending_review -> sent", () => {
    const draft = createMockAutomationHubRepository().getAIReplyDrafts()[0];
    expect(canTransitionDraft(draft, "sent").allowed).toBe(false);
  });

  it("blocks high-risk draft approval with reason", () => {
    const draft = createMockAutomationHubRepository().getAIReplyDrafts()[0];
    const result = canTransitionDraft(draft, "approved");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBeTruthy();
    expect(result.blockedBy).toBe("safety");
  });
});
