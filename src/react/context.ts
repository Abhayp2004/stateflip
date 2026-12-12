import { createContext, useEffect, useLayoutEffect } from 'react';
import type { StateFlipStore } from '../core/store';

export const StoreContext = /* @__PURE__ */ createContext<StateFlipStore | null>(null);

export const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;
