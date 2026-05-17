import { describe, expect, it } from "vitest";
import { canTransitionTask } from "../workflows/taskWorkflow";

describe("automation task workflow", () => {
  it("blocks pending -> completed", () => {
    expect(canTransitionTask("pending", "completed").allowed).toBe(false);
  });

  it("allows pending -> assigned -> running -> completed", () => {
    expect(canTransitionTask("pending", "assigned").allowed).toBe(true);
    expect(canTransitionTask("assigned", "running").allowed).toBe(true);
    expect(canTransitionTask("running", "completed").allowed).toBe(true);
  });
});
