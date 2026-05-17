import { describe, expect, it } from "vitest";
import { createMockAutomationHubRepository } from "../repositories/mockAutomationHubRepository";
import { createEmailIntelligenceService } from "../services/emailIntelligenceService";

describe("customer candidate extraction", () => {
  it("inbound email can create CustomerCandidate", () => {
    const repository = createMockAutomationHubRepository();
    const service = createEmailIntelligenceService(repository);
    const message = repository.getEmailMessages()[0];

    const result = service.extractCustomerCandidate(message);

    expect(result.status).toBe("success");
    expect(result.entity?.source_email_message_id).toBe(message.id);
    expect(result.entity?.email_address).toBe(message.from_email);
    expect(repository.getCustomerCandidates().length).toBe(1);
  });
});
