import { emptyLike, partialOf } from './applyState';
import type { DataStress } from './types';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function mapStrings(value: unknown, fn: (text: string) => string): unknown {
  if (typeof value === 'string') return fn(value);
  if (Array.isArray(value)) return value.map((item) => mapStrings(item, fn));
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) out[key] = mapStrings(child, fn);
    return out;
  }
  return value;
}

function nullFields(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(nullFields);
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      out[key] = child !== null && typeof child === 'object' ? nullFields(child) : null;
    }
    return out;
  }
  return null;
}

function thousandOf(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  const seed = value.length > 0 ? value : [{ id: 0 }];
  const out: unknown[] = [];
  for (let i = 0; i < 1000; i++) {
    const item = seed[i % seed.length];
    out.push(
      item !== null && typeof item === 'object'
        ? { ...(item as Record<string, unknown>), id: i }
        : item,
    );
  }
  return out;
}

const LONG_WORD = 'Supercalifragilisticexpialidocious';

/** Rewrites `data` for a global data-stress mode. `off` returns the same value. */
export function stressData(data: unknown, mode: DataStress): unknown {
  switch (mode) {
    case 'off':
      return data;
    case 'zero':
      return emptyLike(data);
    case 'one':
      return partialOf(data);
    case 'thousand':
      return thousandOf(data);
    case 'nulls':
      return nullFields(data);
    case 'emoji':
      return mapStrings(data, (text) => `${text} 😀`);
    case 'longWords':
      return mapStrings(data, (text) => text.replace(/\S+/g, LONG_WORD));
  }
}
