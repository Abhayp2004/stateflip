import type { NetworkMode, NetworkOptions, NetworkRule } from '../core/types';
import type { Modifier } from './types';

export const DEFAULT_SLOW_DELAY = 3000;
export const DEFAULT_TIMEOUT = 8000;

export interface NetworkPatch {
  mode: NetworkMode;
  rules: readonly NetworkRule[];
}

function getSignal(
  input: RequestInfo | URL,
  init?: RequestInit,
): AbortSignal | undefined {
  if (init?.signal) return init.signal;
  if (typeof Request !== 'undefined' && input instanceof Request) return input.signal;
  return undefined;
}

function abortError(): Error {
  try {
    return new DOMException('The operation was aborted.', 'AbortError');
  } catch {
    const error = new Error('The operation was aborted.');
    error.name = 'AbortError';
    return error;
  }
}

function timeoutError(): Error {
  try {
    return new DOMException('StateFlip network timeout', 'TimeoutError');
  } catch {
    const error = new Error('StateFlip network timeout');
    error.name = 'TimeoutError';
    return error;
  }
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(abortError());
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export function requestUrl(input: RequestInfo | URL): string {
  if (typeof Request !== 'undefined' && input instanceof Request) return input.url;
  const raw = input instanceof URL ? input.href : String(input);
  try {
    const base = typeof location !== 'undefined' ? location.href : 'http://localhost/';
    return new URL(raw, base).href;
  } catch {
    return raw;
  }
}

/**
 * `*` is a wildcard. A pattern with no star matches when the URL or path contains it.
 * A blank pattern matches nothing, so a half-typed rule never hijacks every request.
 */
export function urlMatches(pattern: string, url: string): boolean {
  const raw = pattern.trim();
  if (!raw) return false;
  if (raw === '*') return true;
  let path: string;
  try {
    const parsed = new URL(url, 'http://localhost');
    path = parsed.pathname + parsed.search;
  } catch {
    path = url;
  }
  if (!raw.includes('*')) return url.includes(raw) || path.includes(raw);
  const source = raw
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  const re = new RegExp(source);
  return re.test(url) || re.test(path);
}

export function matchNetworkRule(
  url: string,
  rules: readonly NetworkRule[],
): NetworkRule | null {
  for (const rule of rules) {
    if (urlMatches(rule.pattern, url)) return rule;
  }
  return null;
}

type Decision =
  | { kind: 'pass' }
  | { kind: 'delay'; ms: number }
  | { kind: 'reject' }
  | { kind: '500' }
  | { kind: 'timeout'; ms: number }
  | { kind: 'empty' }
  | { kind: 'malformed' };

const FAIL_BODY = JSON.stringify({ error: 'Forced network failure (StateFlip)' });

function responseFor(decision: Decision): Response {
  if (decision.kind === '500') {
    return new Response(FAIL_BODY, {
      status: 500,
      statusText: 'Internal Server Error',
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (decision.kind === 'malformed') {
    return new Response('{', {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return new Response('', { status: 200 });
}

/**
 * Wraps `window.fetch` and `XMLHttpRequest`.
 * A matching URL rule wins over the global slow/fail mode.
 */
export function createNetworkModifier(
  options: NetworkOptions = {},
): Modifier<NetworkMode | NetworkPatch> {
  const delay = options.slowDelay ?? DEFAULT_SLOW_DELAY;
  const failMode = options.failMode ?? 'reject';
  let originalFetch: typeof fetch | null = null;
  let originalXHR: typeof XMLHttpRequest | null = null;
  let mode: NetworkMode = 'normal';
  let rules: readonly NetworkRule[] = [];

  const decide = (url: string): Decision => {
    const rule = matchNetworkRule(url, rules);
    if (rule) {
      if (rule.action === 'delay') return { kind: 'delay', ms: rule.ms ?? delay };
      if (rule.action === 'timeout')
        return { kind: 'timeout', ms: rule.ms ?? DEFAULT_TIMEOUT };
      if (rule.action === '500') return { kind: '500' };
      if (rule.action === 'empty') return { kind: 'empty' };
      return { kind: 'malformed' };
    }
    if (mode === 'slow') return { kind: 'delay', ms: delay };
    if (mode === 'fail') return failMode === '500' ? { kind: '500' } : { kind: 'reject' };
    return { kind: 'pass' };
  };

  const installFetch = () => {
    const realFetch = window.fetch;
    originalFetch = realFetch;
    window.fetch = function stateflipFetch(input: RequestInfo | URL, init?: RequestInit) {
      const decision = decide(requestUrl(input));
      if (decision.kind === 'pass') return realFetch.call(window, input, init);
      if (decision.kind === 'reject') {
        return Promise.reject(new TypeError('Failed to fetch (forced by StateFlip)'));
      }
      if (decision.kind === 'timeout') {
        return wait(decision.ms, getSignal(input, init)).then(() =>
          Promise.reject(timeoutError()),
        );
      }
      if (decision.kind === 'delay') {
        return wait(decision.ms, getSignal(input, init)).then(() =>
          realFetch.call(window, input, init),
        );
      }
      return Promise.resolve(responseFor(decision));
    };
  };

  const installXHR = () => {
    const Native = window.XMLHttpRequest;
    originalXHR = Native;

    function StateFlipXHR(this: unknown) {
      const native = new Native();
      let url = '';
      let timer = 0;
      let hijacked = false;
      const listeners = new Map<string, Set<EventListener>>();

      const emit = (type: string) => {
        const event = new ProgressEvent(type);
        const handler = (api as unknown as Record<string, unknown>)[`on${type}`] as
          ((event: Event) => void) | null;
        if (typeof handler === 'function') handler.call(api, event);
        listeners.get(type)?.forEach((fn) => fn.call(api, event));
      };

      const mirror = () => {
        api.readyState = native.readyState;
        api.status = native.status;
        api.statusText = native.statusText;
        api.response = native.response;
        api.responseText = native.responseText;
        api.responseURL = native.responseURL;
      };

      for (const type of [
        'readystatechange',
        'load',
        'error',
        'timeout',
        'abort',
        'loadend',
        'progress',
      ]) {
        native.addEventListener(type, () => {
          if (hijacked) return;
          mirror();
          emit(type);
        });
      }

      const finish = (decision: Decision) => {
        hijacked = true;
        api.readyState = 4;
        if (decision.kind === 'reject') {
          emit('error');
          emit('loadend');
          return;
        }
        if (decision.kind === 'timeout') {
          emit('timeout');
          emit('loadend');
          return;
        }
        const body =
          decision.kind === '500' ? FAIL_BODY : decision.kind === 'malformed' ? '{' : '';
        api.status = decision.kind === '500' ? 500 : 200;
        api.statusText = decision.kind === '500' ? 'Internal Server Error' : 'OK';
        api.responseText = body;
        if (native.responseType === 'json') {
          try {
            api.response = body ? JSON.parse(body) : null;
          } catch {
            api.response = null;
          }
        } else {
          api.response = body;
        }
        emit('readystatechange');
        emit('load');
        emit('loadend');
      };

      const api = {
        UNSENT: 0,
        OPENED: 1,
        HEADERS_RECEIVED: 2,
        LOADING: 3,
        DONE: 4,
        readyState: 0,
        status: 0,
        statusText: '',
        response: '' as unknown,
        responseText: '',
        responseURL: '',
        upload: native.upload,
        onreadystatechange: null as ((event: Event) => void) | null,
        onload: null as ((event: Event) => void) | null,
        onerror: null as ((event: Event) => void) | null,
        ontimeout: null as ((event: Event) => void) | null,
        onabort: null as ((event: Event) => void) | null,
        onloadend: null as ((event: Event) => void) | null,
        onprogress: null as ((event: Event) => void) | null,
        open(
          method: string,
          nextUrl: string | URL,
          async?: boolean,
          username?: string | null,
          password?: string | null,
        ) {
          url = String(nextUrl);
          api.readyState = 1;
          return native.open(method, nextUrl, async ?? true, username, password);
        },
        setRequestHeader(name: string, value: string) {
          native.setRequestHeader(name, value);
        },
        getResponseHeader(name: string) {
          return hijacked ? null : native.getResponseHeader(name);
        },
        getAllResponseHeaders() {
          return hijacked ? '' : native.getAllResponseHeaders();
        },
        overrideMimeType(mime: string) {
          native.overrideMimeType(mime);
        },
        send(body?: Document | XMLHttpRequestBodyInit | null) {
          const decision = decide(requestUrl(url));
          if (decision.kind === 'pass') {
            native.send(body);
            return;
          }
          if (decision.kind === 'delay') {
            timer = window.setTimeout(() => native.send(body), decision.ms);
            return;
          }
          const waitMs = decision.kind === 'timeout' ? decision.ms : 0;
          timer = window.setTimeout(() => finish(decision), waitMs);
        },
        abort() {
          window.clearTimeout(timer);
          if (!hijacked) native.abort();
          else emit('abort');
        },
        addEventListener(type: string, listener: EventListener) {
          let set = listeners.get(type);
          if (!set) {
            set = new Set();
            listeners.set(type, set);
          }
          set.add(listener);
        },
        removeEventListener(type: string, listener: EventListener) {
          listeners.get(type)?.delete(listener);
        },
        dispatchEvent(event: Event) {
          emit(event.type);
          return true;
        },
      };

      // Request options must reach the real XHR, or JSON parsing and timeouts break.
      for (const key of ['responseType', 'timeout', 'withCredentials'] as const) {
        Object.defineProperty(api, key, {
          enumerable: true,
          get: () => native[key],
          set: (value) => {
            (native as unknown as Record<string, unknown>)[key] = value;
          },
        });
      }

      return api;
    }

    StateFlipXHR.prototype = Native.prototype;
    StateFlipXHR.UNSENT = Native.UNSENT;
    StateFlipXHR.OPENED = Native.OPENED;
    StateFlipXHR.HEADERS_RECEIVED = Native.HEADERS_RECEIVED;
    StateFlipXHR.LOADING = Native.LOADING;
    StateFlipXHR.DONE = Native.DONE;
    window.XMLHttpRequest = StateFlipXHR as unknown as typeof XMLHttpRequest;
  };

  return {
    apply(next) {
      if (typeof next === 'string') {
        mode = next;
        rules = [];
      } else {
        mode = next.mode;
        rules = next.rules;
      }
      if (originalFetch || typeof window.fetch !== 'function') return;
      installFetch();
      if (typeof XMLHttpRequest === 'function') installXHR();
    },
    cleanup() {
      mode = 'normal';
      rules = [];
      if (originalFetch) {
        window.fetch = originalFetch;
        originalFetch = null;
      }
      if (originalXHR) {
        window.XMLHttpRequest = originalXHR;
        originalXHR = null;
      }
    },
  };
}
