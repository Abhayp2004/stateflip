const ALWAYS = '(min-width: 0px)';
const NEVER = '(min-width: 99999px)';

// Regex literals rather than `new RegExp`, which bundlers can't drop from production.
/** `(max-width: 760px)`, `(min-width: 48rem)`, `(width: 390px)` */
const PLAIN = /\(\s*(min-|max-)?width\s*:\s*(\d*\.?\d+)(px|em|rem)\s*\)/gi;
/** `(width >= 600px)` */
const RANGE = /\(\s*width\s*([<>]=?|=)\s*(\d*\.?\d+)(px|em|rem)\s*\)/gi;
/** `(600px <= width)` and `(320px <= width < 600px)` */
const REVERSED =
  /\(\s*(\d*\.?\d+)(px|em|rem)\s*([<>]=?|=)\s*width\s*(?:([<>]=?)\s*(\d*\.?\d+)(px|em|rem)\s*)?\)/gi;

function toPx(value: string, unit: string): number {
  // Media queries resolve em and rem against the browser's initial size, not the root's.
  return Number(value) * (unit.toLowerCase() === 'px' ? 1 : 16);
}

function compare(left: number, operator: string, right: number): boolean {
  switch (operator) {
    case '<':
      return left < right;
    case '<=':
      return left <= right;
    case '>':
      return left > right;
    case '>=':
      return left >= right;
    default:
      return left === right;
  }
}

/**
 * Replaces each width feature with one that always or never matches at `width`.
 * Everything else in the query, such as `print` or `not`, still applies.
 */
export function rewriteWidthQuery(query: string, width: number): string {
  const answer = (matches: boolean) => (matches ? ALWAYS : NEVER);
  return (
    query
      .replace(REVERSED, (_, a, unitA, first, second, b, unitB) =>
        answer(
          compare(toPx(a, unitA), first, width) &&
            (!second || compare(width, second, toPx(b, unitB))),
        ),
      )
      .replace(RANGE, (_, operator, value, unit) =>
        answer(compare(width, operator, toPx(value, unit))),
      )
      // Last, because the answers above are themselves plain width features: 0px and
      // 99999px give the same answer when they pass through again.
      .replace(PLAIN, (_, bound, value, unit) => {
        const operator = !bound ? '=' : bound.toLowerCase() === 'min-' ? '>=' : '<=';
        return answer(compare(width, operator, toPx(value, unit)));
      })
  );
}

interface Rewritten {
  original: string;
  applied: string;
}

/** Makes `@media` width rules in the page's stylesheets answer for an emulated width. */
export function createMediaWidth() {
  let rewritten = new Map<MediaList, Rewritten>();
  let observer: MutationObserver | null = null;
  let width = 0;

  const scan = () => {
    const next = new Map<MediaList, Rewritten>();
    // A preset can be wider than the window, but the page can't be.
    const effective = Math.min(width, window.innerWidth);

    const visitMedia = (media: MediaList) => {
      const known = rewritten.get(media);
      const current = media.mediaText;
      const original = known && known.applied === current ? known.original : current;
      const target = rewriteWidthQuery(original, effective);
      if (target === original && !known) return;
      if (target !== current) media.mediaText = target;
      next.set(media, { original, applied: media.mediaText });
    };
    const visitSheet = (sheet: CSSStyleSheet) => {
      if (sheet.media?.length) visitMedia(sheet.media);
      try {
        visitRules(sheet.cssRules);
      } catch {
        // Cross-origin stylesheets can't be read, so their breakpoints stay real.
      }
    };
    const visitRules = (rules: CSSRuleList) => {
      for (const rule of Array.from(rules)) {
        const { media, styleSheet, cssRules } = rule as Partial<CSSMediaRule> &
          Partial<CSSImportRule>;
        if (styleSheet) visitSheet(styleSheet);
        else if (media) visitMedia(media);
        if (cssRules?.length) visitRules(cssRules);
      }
    };

    for (const sheet of [
      ...Array.from(document.styleSheets),
      ...(document.adoptedStyleSheets ?? []),
    ]) {
      visitSheet(sheet);
    }
    rewritten = next;
  };

  const stop = () => {
    observer?.disconnect();
    observer = null;
    window.removeEventListener('resize', scan);
    document.removeEventListener('load', scan, true);
    for (const [media, { original, applied }] of rewritten) {
      if (media.mediaText === applied) media.mediaText = original;
    }
    rewritten.clear();
  };

  return {
    start(next: number) {
      width = next;
      if (!observer) {
        // Code-split and hot-reloaded styles arrive later.
        observer = new MutationObserver(scan);
        observer.observe(document.head, {
          childList: true,
          subtree: true,
          characterData: true,
        });
        window.addEventListener('resize', scan);
        // Linked stylesheets have no rules until they load. `load` only captures.
        document.addEventListener('load', scan, true);
      }
      scan();
    },
    stop,
  };
}
