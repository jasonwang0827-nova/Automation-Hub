import { statusBadge } from "./statusBadge";

export function safetyBanner(): string {
  return `
    <section class="safety-banner">
      <div>
        <strong>安全模式已锁定。</strong>
        <p>不自动发送邮件，不写入真实 HubSpot，不调用真实 Gmail、Outlook 或 OpenClaw。敏感内容必须人工审批。</p>
      </div>
      ${statusBadge("仅 Mock", "info")}
    </section>
  `;
}

export function twoColumn(left: string, right: string): string {
  return `<section class="grid-two">${left}${right}</section>`;
}
