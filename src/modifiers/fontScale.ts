import type { FontScale } from '../core/types';
import type { Modifier } from './types';

function computedPx(el: HTMLElement): number {
  const value = parseFloat(getComputedStyle(el).fontSize);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * Scales the root font-size as a percentage of the browser default, on top of whatever
 * size the app already sets, then restores the original inline value.
 */
export function createFontScaleModifier(): Modifier<FontScale> {
  let applied = false;
  let original = '';
  return {
    apply(scale) {
      const html = document.documentElement;
      if (!applied) {
        original = html.style.fontSize;
        applied = true;
      }
      html.style.fontSize = original;
      const appSize = computedPx(html);
      html.style.fontSize = '100%';
      const browserDefault = computedPx(html);
      const ratio = appSize && browserDefault ? appSize / browserDefault : 1;
      html.style.fontSize = `${Math.round(ratio * scale * 1000) / 10}%`;
    },
    cleanup() {
      if (!applied) return;
      document.documentElement.style.fontSize = original;
      applied = false;
    },
  };
}
