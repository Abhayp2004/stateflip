export interface Modifier<V> {
  apply(value: V): void;
  /** Restores the page exactly. Safe to call when not applied. */
  cleanup(): void;
}
