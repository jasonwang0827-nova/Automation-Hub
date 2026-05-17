import { describe, expect, it } from "vitest";
import { renderMutationFeedback } from "../components/mutationFeedback";
import { createAutomationHubStore, type PageFeedbackKey } from "../store/automationHubStore";
import type { MutationResult } from "../types/mutation";

const pageKeys: PageFeedbackKey[] = [
  "lead-inbox",
  "lead-review",
  "mail-accounts",
  "automation-agents",
  "automation-tasks",
  "ai-draft-review",
  "follow-up-tasks",
  "hubspot-sync"
];

describe("page feedback store", () => {
  it("stores independent MutationResult feedback for each supported page", () => {
    const store = createAutomationHubStore();

    pageKeys.forEach((pageKey) => {
      const result: MutationResult<unknown> = {
        status: "success",
        allowed: true,
        entity: { pageKey }
      };
      store.setPageFeedback(pageKey, result);
    });

    pageKeys.forEach((pageKey) => {
      expect(store.getPageFeedback(pageKey)?.status).toBe("success");
      expect(store.getPageFeedback(pageKey)?.entity).toEqual({ pageKey });
    });
  });

  it("clearPageFeedback clears only the selected page", () => {
    const store = createAutomationHubStore();
    store.setPageFeedback("lead-review", { status: "success", allowed: true });
    store.setPageFeedback("ai-draft-review", { status: "blocked", allowed: false, reason: "需要人工审核" });

    store.clearPageFeedback("lead-review");

    expect(store.getPageFeedback("lead-review")).toBeUndefined();
    expect(store.getPageFeedback("ai-draft-review")?.status).toBe("blocked");
  });

  it("renders blocked page feedback reason directly", () => {
    const store = createAutomationHubStore();
    store.setPageFeedback("automation-tasks", {
      status: "blocked",
      allowed: false,
      reason: "当前状态不允许该流转",
      blockedBy: "lifecycle"
    });

    const html = renderMutationFeedback(store.getPageFeedback("automation-tasks"));
    expect(html).toContain("操作被阻止");
    expect(html).toContain("当前状态不允许该流转");
  });

  it("renders high-risk human approval warning from page feedback", () => {
    const store = createAutomationHubStore();
    store.setPageFeedback("ai-draft-review", {
      status: "blocked",
      allowed: false,
      reason: "高风险草稿不能自动审核通过",
      blockedBy: "safety",
      requiresHumanApproval: true,
      riskLevel: "high"
    });

    expect(renderMutationFeedback(store.getPageFeedback("ai-draft-review"))).toContain("需要人工审批");
  });
});
