import { emptyLike, partialOf } from './applyState';
import type { DataStress } from './types';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

const IDENTITY_FIELD = /^(?:id|key|slug|sku|uuid)s?$/i;
const ASSET_FIELD =
  /^(?:image|photo|thumbnail|avatar|icon|video|audio|asset|src|href|url|uri|path)s?(?:[_-]?(?:id|url|uri|src|path)s?)?$/i;
const RESOURCE_STRING = /^(?:(?:https?|data|blob|mailto|tel):|\.{0,2}\/|#)\S+$/i;

/** Keeps keys and resource references usable while stressing renderable data. */
function mapFields(value: unknown, transform: (value: unknown) => unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => mapFields(item, transform));
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      out[key] =
        IDENTITY_FIELD.test(key) || ASSET_FIELD.test(key)
          ? child
          : mapFields(child, transform);
    }
    return out;
  }
  if (typeof value === 'string' && RESOURCE_STRING.test(value)) return value;
  return transform(value);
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
      return mapFields(data, () => null);
    case 'emoji':
      return mapFields(data, (value) =>
        typeof value === 'string' ? `${value} 😀` : value,
      );
    case 'longWords':
      return mapFields(data, (value) =>
        typeof value === 'string' ? value.replace(/\S+/g, LONG_WORD) : value,
      );
  }
}
