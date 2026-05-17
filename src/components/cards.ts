export function statCard(label: string, value: number, note: string): string {
  return `
    <article class="stat-card">
      <span>${label}</span>
      <strong>${value}</strong>
      <small>${note}</small>
    </article>
  `;
}

export function recordCard(content: string, options: { danger?: boolean } = {}): string {
  return `<article class="record-card ${options.danger ? "danger-card" : ""}">${content}</article>`;
}
