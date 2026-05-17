function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function renderJsonViewer(title: string, value: unknown, note = ""): string {
  return `
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2>${title}</h2>
          ${note ? `<p>${note}</p>` : ""}
        </div>
      </div>
      <pre class="json-viewer"><code>${escapeHtml(JSON.stringify(value, null, 2))}</code></pre>
    </section>
  `;
}
