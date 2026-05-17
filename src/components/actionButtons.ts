export function disabledActionButton(label: string, reason: string): string {
  return `<button class="action-button" type="button" disabled title="${reason}">${label}</button>`;
}

export function mockActionButton(label: string, action: string, id: string, extraData: Record<string, string> = {}): string {
  const extraAttrs = Object.entries(extraData)
    .map(([key, value]) => `data-${key}="${value}"`)
    .join(" ");
  return `<button class="action-button" type="button" data-action="${action}" data-id="${id}" ${extraAttrs}>${label}</button>`;
}

export function actionBar(buttons: string[]): string {
  return `<div class="action-bar">${buttons.join("")}</div>`;
}
