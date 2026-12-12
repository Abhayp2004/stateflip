import { createElement, useContext, type ReactNode } from 'react';
import type { UIStateName } from '../core/types';
import { StoreContext } from './context';
import { useUIOverride } from './useUIOverride';

export interface StateBoundaryProps {
  /** Unique id shown in the overlay and used in share links. */
  id: string;
  /** Display name in the overlay. Defaults to the id. */
  label?: string;
  /** Rendered instead of children while `loading` is forced. */
  loading?: ReactNode;
  /** Rendered instead of children while `empty` is forced. */
  empty?: ReactNode;
  /** Rendered instead of children while `error` is forced. */
  error?: ReactNode;
  /** Rendered instead of children while `partial` is forced. */
  partial?: ReactNode;
  children?: ReactNode;
}

const FALLBACK_KEYS = ['loading', 'empty', 'error', 'partial'] as const;
const boundaryStyle = { display: 'contents' } as const;

/**
 * Swaps children for the matching fallback while a state is forced.
 * Only states with a fallback prop are offered in the overlay.
 */
export function StateBoundary(props: StateBoundaryProps) {
  const { id, label, children } = props;
  const states: UIStateName[] = ['success'];
  for (const key of FALLBACK_KEYS) if (props[key] !== undefined) states.push(key);

  const store = useContext(StoreContext);
  const override = useUIOverride(id, label, states);

  if (!store) return <>{children}</>;
  return createElement(
    'stateflip-boundary',
    { 'data-stateflip-id': id, style: boundaryStyle },
    override ? props[override] : children,
  );
}
