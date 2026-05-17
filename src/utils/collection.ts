export function byId<T extends { id: string }>(items: T[], id: string | null): T | undefined {
  return id ? items.find((item) => item.id === id) : undefined;
}

export function count<T>(items: T[], predicate: (item: T) => boolean): number {
  return items.filter(predicate).length;
}

export function empty(value: string | null | undefined): string {
  return value ?? "无";
}
