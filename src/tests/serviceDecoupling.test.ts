import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";
import { createHubSpotSyncService } from "../services/hubSpotSyncService";
import { createLeadService } from "../services/leadService";
import { createTaskRouterService } from "../services/taskRouterService";
import type { AutomationHubRepository } from "../repositories/types";
import { mockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";

const serviceFiles = [
  "src/services/leadService.ts",
  "src/services/taskRouterService.ts",
  "src/services/emailIntelligenceService.ts",
  "src/services/hubSpotSyncService.ts"
];

describe("service repository decoupling", () => {
  it("does not import mockData directly from service files", () => {
    for (const file of serviceFiles) {
      const source = readFileSync(join(process.cwd(), file), "utf8");
      expect(source).not.toContain("../data/mockData");
      expect(source).not.toContain("mockData.");
    }
  });

  it("can run services against the repository interface", () => {
    const repository: AutomationHubRepository = mockAutomationHubRepository;
    const leadService = createLeadService(repository);
    const taskRouterService = createTaskRouterService(repository);
    const emailService = createEmailIntelligenceService(repository);
    const hubSpotService = createHubSpotSyncService(repository);

    expect(leadService.getLeads().length).toBeGreaterThan(0);
    expect(taskRouterService.getAutomationTasks().length).toBeGreaterThan(0);
    expect(emailService.getPendingDrafts().every((draft) => draft.draft_status === "pending_review")).toBe(true);
    expect(hubSpotService.getPendingHubSpotSyncs().every((sync) => sync.sync_status === "pending")).toBe(true);
  });
});
