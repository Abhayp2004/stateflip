import type { Modifier } from './types';

/** Sets dir="rtl" on <html> and restores the original attribute (or its absence). */
export function createRtlModifier(): Modifier<void> {
  let applied = false;
  let original: string | null = null;
  return {
    apply() {
      const html = document.documentElement;
      if (!applied) {
        original = html.getAttribute('dir');
        applied = true;
      }
      html.setAttribute('dir', 'rtl');
    },
    cleanup() {
      if (!applied) return;
      const html = document.documentElement;
      if (original === null) html.removeAttribute('dir');
      else html.setAttribute('dir', original);
      applied = false;
    },
  };
}
