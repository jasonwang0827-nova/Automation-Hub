import { describe, expect, it } from "vitest";
import { canTransitionLead } from "../workflows/leadWorkflow";

describe("lead workflow", () => {
  it("blocks raw_lead -> customer", () => {
    expect(canTransitionLead("raw_lead", "customer").allowed).toBe(false);
  });

  it("allows raw_lead -> enriched_lead -> qualified_lead", () => {
    expect(canTransitionLead("raw_lead", "enriched_lead").allowed).toBe(true);
    expect(canTransitionLead("enriched_lead", "qualified_lead").allowed).toBe(true);
  });

  it("blocks disqualified -> qualified_lead", () => {
    expect(canTransitionLead("disqualified", "qualified_lead").allowed).toBe(false);
  });
});
