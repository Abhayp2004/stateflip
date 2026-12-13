export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

function escapeAttr(value: string): string {
  return value.replace(/["\\]/g, '\\$&');
}

function boxOf(el: Element): Box | null {
  let rects = [el.getBoundingClientRect()];
  // `display: contents` wrappers have no box of their own, so measure their children.
  if (rects[0]!.width === 0 && rects[0]!.height === 0) {
    rects = Array.from(el.children, (child) => child.getBoundingClientRect()).filter(
      (r) => r.width > 0 || r.height > 0,
    );
  }
  if (rects.length === 0) return null;
  const top = Math.min(...rects.map((r) => r.top));
  const left = Math.min(...rects.map((r) => r.left));
  const bottom = Math.max(...rects.map((r) => r.bottom));
  const right = Math.max(...rects.map((r) => r.right));
  return { top, left, width: right - left, height: bottom - top };
}

/** Box of the first element matching a CSS selector, for pointing at an accessibility issue. */
export function findSelectorBox(selector: string): Box | null {
  if (typeof document === 'undefined') return null;
  try {
    const node = document.querySelector(selector);
    return node ? boxOf(node) : null;
  } catch {
    return null;
  }
}

/** Boxes of every element marked with `data-stateflip-id="<id>"` (StateBoundary adds it for you). */
export function findBoxes(id: string): Box[] {
  if (typeof document === 'undefined') return [];
  const nodes = document.querySelectorAll(`[data-stateflip-id="${escapeAttr(id)}"]`);
  return Array.from(nodes, boxOf).filter((b): b is Box => b !== null);
}
