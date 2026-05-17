import { statusBadge } from "./statusBadge";
import type { RiskLevel } from "../types/domain";

export function riskBadge(level: RiskLevel): string {
  const variant = level === "high" ? "danger" : level === "medium" ? "warning" : "success";
  const label = level === "high" ? "高风险" : level === "medium" ? "中风险" : "低风险";
  return statusBadge(label, variant);
}
