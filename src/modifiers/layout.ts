import type { ViewportPreset, ZoomLevel } from '../core/types';
import { createMediaWidth } from './mediaWidth';
import type { Modifier } from './types';

export interface LayoutState {
  viewport: ViewportPreset;
  zoom: ZoomLevel;
  highlightOverflow: boolean;
}

const WIDTHS: Record<Exclude<ViewportPreset, 'full'>, number> = {
  mobile: 390,
  tablet: 768,
  desktop: 1280,
};

/** Emulated width in pixels, or undefined for the real one. */
export function viewportWidth(viewport: ViewportPreset): number | undefined {
  return viewport === 'full' ? undefined : WIDTHS[viewport];
}

const STYLE_ID = 'stateflip-layout';

function ensureStyle() {
  let style = document.getElementById(STYLE_ID);
  if (style) return style;
  style = document.createElement('style');
  style.id = STYLE_ID;
  style.setAttribute('data-stateflip-ignore', '');
  style.textContent =
    Object.entries(WIDTHS)
      .map(
        ([name, width]) =>
          `html[data-stateflip-viewport="${name}"] body{max-width:${width}px;margin-inline:auto;min-height:100vh;box-shadow:0 0 0 1px rgba(0,0,0,.2)}`,
      )
      .join('') +
    // Zoom page content only; the overlay host and outlines keep their real size.
    'html[data-stateflip-zoom] body>:not(stateflip-root):not([data-stateflip-ignore]){zoom:var(--stateflip-zoom)}';
  document.head.appendChild(style);
  return style;
}

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const MAX_OUTLINES = 30;

/**
 * Elements whose content is clipped by an overflow or ellipsis rule.
 * A pure DOM query: callers format the result (boxes for the painter, selectors
 * for reports). Returns at most `limit` elements as a scan-cost guard.
 *
 * `root` scopes the scan to one subtree, so the `limit` guard is spent on the
 * caller's own elements instead of unrelated clipped nodes elsewhere on the page.
 */
export function clippedElements(
  limit: number = MAX_OUTLINES,
  root: ParentNode = document.body,
): HTMLElement[] {
  const found: HTMLElement[] = [];
  for (const el of root.querySelectorAll('*')) {
    if (!(el instanceof HTMLElement)) continue;
    if (el.closest('[data-stateflip-ignore], stateflip-root')) continue;
    if (el.dataset.stateflipOverflow === '1') continue;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    const clippedX =
      (style.overflowX === 'hidden' ||
        style.overflowX === 'clip' ||
        style.textOverflow === 'ellipsis') &&
      el.scrollWidth > el.clientWidth + 1;
    const clippedY =
      (style.overflowY === 'hidden' ||
        style.overflowY === 'clip' ||
        style.overflowY === 'auto' ||
        style.overflowY === 'scroll') &&
      el.scrollHeight > el.clientHeight + 1;
    if (!clippedX && !clippedY) continue;
    found.push(el);
    if (found.length >= limit) break;
  }
  return found;
}

/**
 * Elements whose own text runs past their box without being clipped, so it lands on
 * top of whatever is next to them. Elements that only pass on a child's overflow are
 * left out: the child is the one to report.
 */
export function spillingElements(limit: number, root: ParentNode): HTMLElement[] {
  const found: HTMLElement[] = [];
  for (const el of root.querySelectorAll('*')) {
    if (found.length >= limit) break;
    if (!(el instanceof HTMLElement)) continue;
    // Inline boxes report a client width of 0.
    if (el.clientWidth === 0 || el.scrollWidth <= el.clientWidth + 1) continue;
    const ownText = Array.from(el.childNodes).some(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
    );
    if (!ownText || el.closest('[data-stateflip-ignore], stateflip-root')) continue;
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden') continue;
    if (style.overflowX && style.overflowX !== 'visible') continue;
    found.push(el);
  }
  return found;
}

function overflowBoxes(): Box[] {
  const boxes: Box[] = [];
  for (const el of clippedElements()) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) continue;
    boxes.push({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    });
  }
  return boxes;
}

/** Viewport width, CSS zoom, and outlines for clipped overflow. */
export function createLayoutModifier(): Modifier<LayoutState> {
  const mediaWidth = createMediaWidth();
  let applied = false;
  let timer = 0;
  let interval = 0;
  let outlines: HTMLElement[] = [];

  const clearOutlines = () => {
    outlines.forEach((node) => node.remove());
    outlines = [];
  };

  const paint = () => {
    clearOutlines();
    if (document.documentElement.dataset.stateflipHighlight !== '1') return;
    for (const box of overflowBoxes()) {
      const mark = document.createElement('div');
      mark.setAttribute('data-stateflip-ignore', '');
      mark.dataset.stateflipOverflow = '1';
      mark.title = 'Clipped overflow';
      mark.style.cssText = [
        'position:fixed',
        `top:${box.top}px`,
        `left:${box.left}px`,
        `width:${box.width}px`,
        `height:${box.height}px`,
        'border:2px solid #e11d48',
        'border-radius:4px',
        'pointer-events:none',
        'z-index:2147483644',
        'box-sizing:border-box',
      ].join(';');
      document.body.appendChild(mark);
      outlines.push(mark);
    }
  };

  const schedule = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(paint, 60);
  };

  return {
    apply(state) {
      const html = document.documentElement;
      if (!applied) {
        applied = true;
        ensureStyle();
        window.addEventListener('scroll', schedule, true);
        window.addEventListener('resize', schedule);
      }
      if (state.viewport === 'full') delete html.dataset.stateflipViewport;
      else html.dataset.stateflipViewport = state.viewport;
      const width = viewportWidth(state.viewport);
      if (width === undefined) mediaWidth.stop();
      else mediaWidth.start(width);
      if (state.zoom === 1) {
        delete html.dataset.stateflipZoom;
        html.style.removeProperty('--stateflip-zoom');
      } else {
        html.dataset.stateflipZoom = String(state.zoom);
        html.style.setProperty('--stateflip-zoom', String(state.zoom));
      }
      window.clearInterval(interval);
      if (!state.highlightOverflow) {
        delete html.dataset.stateflipHighlight;
      } else {
        html.dataset.stateflipHighlight = '1';
        // Content changes (data loading, stress modes) can create new overflow at any time.
        interval = window.setInterval(paint, 1000);
      }
      schedule();
    },
    cleanup() {
      if (!applied) return;
      const html = document.documentElement;
      delete html.dataset.stateflipViewport;
      delete html.dataset.stateflipHighlight;
      delete html.dataset.stateflipZoom;
      html.style.removeProperty('--stateflip-zoom');
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      window.clearTimeout(timer);
      window.clearInterval(interval);
      clearOutlines();
      mediaWidth.stop();
      document.getElementById(STYLE_ID)?.remove();
      applied = false;
    },
  };
}
