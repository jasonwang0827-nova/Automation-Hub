import { describe, expect, it } from "vitest";
import { renderMutationFeedback } from "../components/mutationFeedback";
import type { MutationResult } from "../types/mutation";

describe("UI mutation feedback", () => {
  it("renders Chinese success feedback from MutationResult", () => {
    const result: MutationResult<unknown> = {
      status: "success",
      allowed: true
    };

    expect(renderMutationFeedback(result)).toContain("操作已完成");
  });

  it("renders Chinese blocked feedback and reason from MutationResult", () => {
    const result: MutationResult<unknown> = {
      status: "blocked",
      allowed: false,
      reason: "当前状态不允许该流转",
      blockedBy: "lifecycle"
    };

    const html = renderMutationFeedback(result);
    expect(html).toContain("操作被阻止");
    expect(html).toContain("当前状态不允许该流转");
  });

  it("renders human approval warning for high-risk blocked results", () => {
    const result: MutationResult<unknown> = {
      status: "blocked",
      allowed: false,
      reason: "高风险草稿不能自动审核通过",
      blockedBy: "safety",
      requiresHumanApproval: true,
      riskLevel: "high"
    };

    expect(renderMutationFeedback(result)).toContain("需要人工审批");
  });

  it("renders Chinese failed feedback and errorMessage from MutationResult", () => {
    const result: MutationResult<unknown> = {
      status: "failed",
      allowed: false,
      errorMessage: "Lead not found"
    };

    const html = renderMutationFeedback(result);
    expect(html).toContain("操作失败");
    expect(html).toContain("Lead not found");
  });
});
