const FILL = 'data-stateflip-fill';
const IGNORED = 'stateflip-root,[data-stateflip-ignore],[data-stateflip-ignore] *';

/** Like the real mode: every painted surface goes black and all text goes light. */
export function forcedColorsCss(): string {
  // Built on demand: bundlers keep interpolated module-level strings in production.
  const root = 'html[data-stateflip-forced-colors="active"]';
  const control = ':is(a,button,input,select,textarea,[role="button"])';
  return `
${root}{background:#000 !important}
${root} body,
${root} body *:not(${IGNORED}){
  color:#fff !important;
  border-color:#fff !important;
  box-shadow:none !important;
  text-shadow:none !important;
  transition:none !important;
}
${root} body ${control}:not(${IGNORED}),
${root} body ${control} *:not(${IGNORED}){color:#ff0 !important}
${root} [${FILL}]{background-color:#000 !important}
${root} [${FILL}="gradient"]{background-image:none !important}
`;
}

/** `gradient`, `color`, or null when the element paints nothing behind its content. */
function fillOf(el: Element): string | null {
  const { backgroundColor, backgroundImage } = getComputedStyle(el);
  if (backgroundImage.includes('gradient(') && !backgroundImage.includes('url(')) {
    return 'gradient';
  }
  // `rgba(0, 0, 0, 0)`, or `color(srgb 1 1 1 / 0)` for the newer color spaces.
  const transparent =
    !backgroundColor ||
    backgroundColor === 'transparent' ||
    /^rgba\(.*,\s*0\)$|\/\s*0\)$/.test(backgroundColor);
  return transparent ? null : 'color';
}

/**
 * Marks the elements that paint a background. CSS alone can't tell them from
 * transparent layers, and blackening those (a full-screen toast container, say)
 * would hide the page.
 */
export function createForcedColors() {
  let observer: MutationObserver | null = null;

  const mark = (root: Element) => {
    if (!root.isConnected) return;
    const all = [root, ...Array.from(root.querySelectorAll('*'))].filter(
      (el) => !el.closest(IGNORED),
    );
    // Clear, read, then write, so our own black is never read back as the app's.
    all.forEach((el) => el.removeAttribute(FILL));
    const fills = all.map(fillOf);
    all.forEach((el, i) => {
      if (fills[i]) el.setAttribute(FILL, fills[i]!);
    });
  };

  return {
    start() {
      mark(document.body);
      if (observer) return;
      observer = new MutationObserver((records) => {
        const roots = new Set<Element>();
        for (const record of records) {
          if (record.type === 'attributes') roots.add(record.target as Element);
          else
            record.addedNodes.forEach((node) => {
              if (node instanceof Element) roots.add(node);
            });
        }
        roots.forEach(mark);
      });
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['class', 'style'],
      });
    },
    stop() {
      if (!observer) return;
      observer.disconnect();
      observer = null;
      document.querySelectorAll(`[${FILL}]`).forEach((el) => el.removeAttribute(FILL));
    },
  };
}
