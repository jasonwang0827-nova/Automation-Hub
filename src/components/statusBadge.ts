export type BadgeVariant = "neutral" | "danger" | "warning" | "success" | "info";

export function statusBadge(value: string, variant: BadgeVariant = "neutral"): string {
  return `<span class="badge ${variant}">${value}</span>`;
}

export function approvalBadge(required: boolean): string {
  return required ? statusBadge("需要人工审批", "danger") : statusBadge("未触发审批", "success");
}
