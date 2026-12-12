import type { ForcedState, UIStateMocks, UIStateValues } from './types';

/** Keeps `null` as `null` so code like `error !== null` keeps working. */
function cleared(value: unknown): null | undefined {
  return value === null ? null : undefined;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** An empty value with the same shape as `sample`: [] for arrays, {} for objects, null otherwise. */
export function emptyLike(sample: unknown): unknown {
  if (Array.isArray(sample)) return [];
  if (isPlainObject(sample)) return {};
  if (typeof sample === 'string') return '';
  if (sample instanceof Map) return new Map();
  if (sample instanceof Set) return new Set();
  // Unknown shape (e.g. data not loaded yet): an empty list is the most common case.
  if (sample === undefined) return [];
  return null;
}

/** Trims data to its first item: first array element, first object key. */
export function partialOf(sample: unknown): unknown {
  if (Array.isArray(sample)) return sample.slice(0, 1);
  if (isPlainObject(sample)) {
    const first = Object.keys(sample)[0];
    return first === undefined ? {} : { [first]: sample[first] };
  }
  if (typeof sample === 'string') return sample.slice(0, Math.ceil(sample.length / 2));
  return sample;
}

export function forcedError(id?: string): Error {
  return new Error(id ? `StateFlip: forced error in "${id}"` : 'StateFlip: forced error');
}

/**
 * Returns the values a component should see for a forced state.
 * `shapeHint` is the last real data seen, used to infer the empty shape while data is undefined.
 */
export function applyState<T extends UIStateValues>(
  real: T,
  state: ForcedState | null,
  mocks: UIStateMocks | undefined,
  shapeHint: unknown = real.data,
): T {
  if (state === null) return real;
  const hasMock = (key: keyof UIStateMocks) => mocks !== undefined && key in mocks;

  switch (state) {
    case 'loading':
      return { ...real, loading: true, error: cleared(real.error), data: undefined };
    case 'empty':
      return {
        ...real,
        loading: false,
        error: cleared(real.error),
        data: hasMock('empty') ? mocks!.empty : emptyLike(real.data ?? shapeHint),
      };
    case 'error':
      return {
        ...real,
        loading: false,
        error: hasMock('error') ? mocks!.error : (real.error ?? forcedError()),
        data: cleared(real.data),
      };
    case 'partial':
      return {
        ...real,
        loading: false,
        error: cleared(real.error),
        data: hasMock('partial') ? mocks!.partial : partialOf(real.data ?? shapeHint),
      };
  }
}
