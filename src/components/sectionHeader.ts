export function sectionHeader(title: string, subtitle?: string, trailing?: string): string {
  return `
    <div class="panel-header">
      <div>
        <h2>${title}</h2>
        ${subtitle ? `<p>${subtitle}</p>` : ""}
      </div>
      ${trailing ?? ""}
    </div>
  `;
}
