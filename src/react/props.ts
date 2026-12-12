import type { ReactNode } from 'react';
import type { NetworkOptions } from '../core/types';

export interface StateFlipProviderProps {
  children?: ReactNode;
  /**
   * Turns StateFlip on. When false (and always when NODE_ENV is "production") the provider
   * renders only its children: no overlay, listeners or patches. Default true.
   */
  enabled?: boolean;
  /** Keyboard shortcut that toggles the overlay. Default "ctrl+shift+u". */
  shortcut?: string;
  /** Options for the global Network modifier. */
  network?: NetworkOptions;
  /** Save forced states to localStorage and read `?uistate=` share links. Default true. */
  persist?: boolean;
  /** Open the panel on first render. Default false. */
  defaultOpen?: boolean;
}
