export const sensitiveRiskTerms = [
  "pricing",
  "discount",
  "inventory",
  "payment",
  "refund",
  "replacement",
  "complaint",
  "legal-risk"
] as const;

export type SensitiveRiskTerm = (typeof sensitiveRiskTerms)[number];
