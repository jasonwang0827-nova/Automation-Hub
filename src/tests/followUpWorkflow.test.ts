import { describe, expect, it } from "vitest";
import { canTransitionFollowUp } from "../workflows/followUpWorkflow";

describe("follow-up workflow", () => {
  it("blocks completed -> rescheduled", () => {
    expect(canTransitionFollowUp("completed", "rescheduled").allowed).toBe(false);
  });

  it("allows open -> rescheduled -> completed", () => {
    expect(canTransitionFollowUp("open", "rescheduled").allowed).toBe(true);
    expect(canTransitionFollowUp("rescheduled", "completed").allowed).toBe(true);
  });
});
