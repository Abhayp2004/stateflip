import type { CpuThrottle } from '../core/types';
import type { Modifier } from './types';

export interface SkeletonSample {
  label: string;
  ms: number;
}

const SKELETON = '[aria-busy="true"], .skeleton';

let samples: readonly SkeletonSample[] = [];
const listeners = new Set<() => void>();

export function subscribeSkeletonTimings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSkeletonTimings(): readonly SkeletonSample[] {
  return samples;
}

function pushSample(sample: SkeletonSample) {
  samples = [sample, ...samples].slice(0, 8);
  listeners.forEach((listener) => listener());
}

export function resetSkeletonTimings() {
  samples = [];
  listeners.forEach((listener) => listener());
}

function labelFor(el: Element): string {
  const marked = el.closest('[data-stateflip-id]');
  if (marked instanceof HTMLElement && marked.dataset.stateflipId) {
    return marked.dataset.stateflipId;
  }
  const heading = el.querySelector('h1, h2, h3');
  if (heading?.textContent?.trim()) return heading.textContent.trim().slice(0, 40);
  return el.getAttribute('aria-label') || 'Skeleton';
}

/** Records how long `aria-busy` regions and `.skeleton` nodes stay on screen. */
export function createSkeletonModifier(): Modifier<void> {
  const started = new Map<Element, number>();
  let observer: MutationObserver | null = null;

  const scan = () => {
    const live = new Set(document.querySelectorAll(SKELETON));
    for (const el of live) {
      if (el.closest('stateflip-root, [data-stateflip-ignore]')) continue;
      // Time the outermost busy region only; nested skeleton bars would double-count.
      if (el.parentElement?.closest(SKELETON)) continue;
      if (!started.has(el)) started.set(el, performance.now());
    }
    for (const [el, began] of started) {
      const gone = !el.isConnected || !live.has(el);
      if (!gone) continue;
      started.delete(el);
      pushSample({ label: labelFor(el), ms: Math.round(performance.now() - began) });
    }
  };

  return {
    apply() {
      if (observer) return;
      resetSkeletonTimings();
      observer = new MutationObserver(scan);
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['aria-busy', 'class'],
      });
      scan();
    },
    cleanup() {
      observer?.disconnect();
      observer = null;
      started.clear();
      resetSkeletonTimings();
    },
  };
}

/**
 * Burns a slice of each frame so the main thread feels slower.
 * This is a hint, not Chromium DevTools CPU throttling.
 */
export function createCpuModifier(): Modifier<CpuThrottle> {
  let frame = 0;
  return {
    apply(level) {
      cancelAnimationFrame(frame);
      document.documentElement.dataset.stateflipCpu = String(level);
      const budget = level >= 6 ? 28 : 14;
      const loop = () => {
        const start = performance.now();
        while (performance.now() - start < budget) {
          // Intentional main-thread stall.
        }
        frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);
    },
    cleanup() {
      cancelAnimationFrame(frame);
      frame = 0;
      delete document.documentElement.dataset.stateflipCpu;
    },
  };
}
