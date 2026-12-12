export function padText(value: string, long: boolean): string {
  if (!long) return value;
  return `[!!] ${value} · Supercalifragilistic overflow check`;
}
