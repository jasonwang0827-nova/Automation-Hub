import { describe, expect, it } from "vitest";
import { canTransition, getBlockedReason } from "../workflows/transitionGuard";

describe("transition guard", () => {
  it("returns allowed result for configured transitions", () => {
    const result = canTransition("a", "b", { a: ["b"], b: [] });
    expect(result.allowed).toBe(true);
  });

  it("returns blocked reason for disallowed transitions", () => {
    const result = canTransition("a", "c", { a: ["b"], b: [], c: [] });
    expect(result.allowed).toBe(false);
    expect(getBlockedReason(result)).toContain("a");
  });
});
