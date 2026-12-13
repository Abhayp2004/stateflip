# StateFlip features

StateFlip is an open-source React dev-tool npm package. It lets you force UI states and page-wide conditions inside your **running app** (real routes, real layout), then share that exact view via URL.

**Default shortcut:** <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>U</kbd> (configurable).

**Current package version:** 0.2.0

---

## Core idea

- **No Storybook-style stories required** — connect components with `useUIState` or wrap them with `StateBoundary`.
- **In-context preview** — see loading, empty, error, and partial UI in the same tree, data layer, and CSS as production.
- **Development only** — overlay and modifiers are stripped or noop’d in production; the real bundle stays small.

---

## Component UI states

Each registered component can be forced into:

| State              | Effect                                                                      |
| ------------------ | --------------------------------------------------------------------------- |
| **Real (success)** | Your props / hook values unchanged.                                         |
| **Loading**        | `loading: true`, `data` cleared, error cleared.                             |
| **Empty**          | `data` shaped like empty (`[]`, `{}`, `''`, or `null`) or `mocks.empty`.    |
| **Error**          | `loading: false`, `error` from mocks, real error, or a stable forced error. |
| **Partial**        | `data` reduced to first array item or first object key, or `mocks.partial`. |

**Extras:**

- Optional **per-component mocks** (`empty`, `error`, `partial`) in `useUIState` options.
- Restrict which states appear in the overlay with `options.states`.
- **Multiple instances, one id** — same id flips together; overlay shows a mount count.
- **StrictMode-safe** registration (no duplicate rows from double mount).
- Forced values are **memoized** so dependent effects don’t thrash.
- **Precedence:** a forced component state (e.g. Loading) wins over global **data stress**.

---

## Overlay panel

- Opens with the keyboard shortcut; **does not fire** while focus is in `input`, `textarea`, `select`, or `contenteditable`.
- **Shadow DOM** UI — panel styles don’t leak into your app; your CSS doesn’t style the panel.
- **Search** across registered components.
- **Per-row segmented controls** for Loading / Empty / Error / Partial / Real.
- **Drag** the panel; **arrow keys** move it; **Escape** closes it.
- **Badge** when anything is forced (states or modifiers).
- **Reset all** clears overrides and modifiers.
- **Copy share link** — encodes state in the URL; fallback read-only input if clipboard is blocked.
- **Highlight on hover** — outlines the matching `data-stateflip-id` or `StateBoundary` region.

---

## Registration & discovery

### `useUIState(id, values, options?)`

- Registers the component by `id` (and optional `label`).
- Returns transformed `loading`, `error`, and `data` when a state is forced; other keys pass through unchanged.

### `StateBoundary`

- Wrap subtrees without editing them: provide `loading` / `empty` / `error` / `partial` fallbacks.
- Only states with a fallback are offered in the overlay.
- Forced state **unmounts children** and shows the fallback.

### `data-stateflip-id`

- Add to any element for discovery and hover outline without using the hook.

---

## Persistence & sharing

- **`localStorage`** key `stateflip:v1` when `persist` is enabled on `StateFlipProvider`.
- **`?uistate=`** URL parameter — compact base64url encoding of overrides + modifiers.
- **URL wins** over `localStorage` on load.
- Share links include **v0.2 modifiers** (network rules, data stress, layout, preferences, locale, CPU, skeleton flag, etc.).

---

## Global modifiers (page-wide)

Applied only while enabled; each modifier **cleans up** on disable or provider unmount.

| Modifier             | Behavior                                                                                                                                                          |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RTL**              | Sets `dir="rtl"` on `<html>`, restored on cleanup.                                                                                                                |
| **Long text**        | Pseudo-localization (~40% longer visible text) via `MutationObserver`; skips overlay, form controls, scripts, styles, `contenteditable`, `data-stateflip-ignore`. |
| **Font scale**       | Root font size **100%**, **125%**, or **150%** on top of your app’s base size.                                                                                    |
| **Network (global)** | Patches **`fetch`** and **`XMLHttpRequest`**: **Slow** (default 3s delay, configurable), **Fail** (reject or HTTP 500 via `failMode`).                            |

URL pattern rules (below) **override** global network mode for matching requests.

---

## Deeper testing (v0.2)

All controls live in the same overlay and persist in share links.

### Network by URL pattern

- Up to **20 rules** per session (sanitized on load).
- Pattern: `*` wildcard or **substring** match on URL/path; **blank pattern matches nothing**.
- Per-match actions: **delay**, **HTTP 500**, **timeout**, **empty body**, **malformed JSON** (`{`).
- Works for **`fetch`** and **XHR**; non-matching URLs use the real implementations.
- XHR wrapper forwards **`responseType`**, **`timeout`**, **`withCredentials`**; forced JSON bodies parse when `responseType` is `json`.

### Data stress

Rewrites `data` from `useUIState` when no per-component override is active:

| Mode          | Effect                                         |
| ------------- | ---------------------------------------------- |
| **off**       | No change                                      |
| **zero**      | Empty-like shape                               |
| **one**       | Partial (first item / key)                     |
| **thousand**  | 1000 items (arrays only; non-arrays unchanged) |
| **nulls**     | Leaf fields set to `null`                      |
| **emoji**     | Appends 😀 to strings                          |
| **longWords** | Replaces words with a very long token          |

### Layout stress

| Control                | Effect                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| **Viewport**           | Full, **mobile (390px)**, **tablet (768px)**, **desktop (1280px)** max-width on body                       |
| **Zoom**               | **100%** – **200%** in steps; zoom applies to **page content only** (not `stateflip-root` / ignored nodes) |
| **Highlight overflow** | Red fixed outlines on clipped / ellipsis overflow; refreshes on scroll, resize, and periodically while on  |

### Theme & preferences

Simulates user settings for both **DOM attributes/CSS** and **`matchMedia`** (with `change` notifications):

- **Dark mode** — `color-scheme`, `data-stateflip-scheme`, dark `prefers-color-scheme` when enabled; off uses real OS preference.
- **High contrast** — filter + `prefers-contrast: more`.
- **Reduced motion** — animations/transitions minimized + `prefers-reduced-motion: reduce`.
- **Forced colors** — high-contrast black/yellow styling + `forced-colors: active`.

_Note:_ CSS `@media (prefers-color-scheme: dark)` in your stylesheet still follows the OS unless your app reads `matchMedia` or uses the injected preference attributes.

### Locale & text length

- **Locales:** `off`, `en-US`, `de-DE`, `ja-JP`, `ar-EG` for default-locale **`Intl.DateTimeFormat`**, **`Intl.NumberFormat`**, **`Date` / `Number` `toLocale*`** methods, **`navigator.language` / `languages`**, and `<html lang>`.
- Explicit locales passed in app code are **not** overridden.
- Switching locale **remounts** app children so render-time formatting updates.
- Dispatches **`stateflip-locale`** for apps that want to listen.
- **German-length text** (~30% expansion) replaces **Long text** when both could apply.

### Slow device

- **CPU throttle** hint: **1×**, **4×**, **6×** — busy-wait per animation frame (main-thread stall, not DevTools CPU throttling).
- **Skeleton timing:** observes **`[aria-busy="true"]`** and **`.skeleton`** (outermost region only); keeps last **8** samples; warns under **100 ms** or over **3000 ms** in the panel.

---

## Workflow and accessibility (v0.3)

All of this lives in the same overlay panel.

| Feature                 | What it does                                                                                                                                                                                                                                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Accessibility check** | Runs [axe-core](https://github.com/dequelabs/axe-core) (rule-based, no AI) with your current states forced: contrast, missing labels and names, plus focus-order and keyboard-trap checks. Hover an issue to outline the element. Install `axe-core` as a dev dependency; it loads only when you click the button. |
| **Reaction outlines**   | Pick a state and StateFlip forces it on each component in turn. Green outline: the markup changed. Red dashed: the component ignores it.                                                                                                                                                                           |
| **Coverage report**     | A table of which components handle `empty` and `error`, with gaps listed and a copy-as-Markdown button. Components need a `data-stateflip-id` element; `StateBoundary` adds one.                                                                                                                                   |
| **Scenarios**           | Save "RTL + empty + slow network" under a name and replay it with one click. Stored in `localStorage`.                                                                                                                                                                                                             |
| **Test export**         | Copy a scenario as a Playwright test, a Cypress test, or a Storybook story.                                                                                                                                                                                                                                        |

The keyboard checks move focus briefly while they run, and reaction probing flips states for about a second, so run them on a dev page, not mid-edit.

### Plugins

```ts
// vite.config.ts: strips StateFlip from production builds
import { stateflip } from 'stateflip/vite';
export default { plugins: [stateflip()] };

// next.config.mjs: aliases to stateflip/noop in next build
import { withStateFlip } from 'stateflip/next';
export default withStateFlip({ reactStrictMode: true });
```

```tsx
// Next.js App Router: reports clear when the pathname changes
import { StateFlipProvider } from 'stateflip/next-app';

// React Router (inside your router)
import { StateFlipProvider } from 'stateflip/react-router';
```

```tsx
// .storybook/preview.tsx
import { withStateFlip } from 'stateflip/storybook';
export const decorators = [withStateFlip];

// Button.stories.tsx
import { stateStories, scenarioStory } from 'stateflip/storybook';
export const { Loading, Empty, Error } = stateStories('user-list', [
  'loading',
  'empty',
  'error',
]);
export const Arabic = scenarioStory('RTL + empty', {
  overrides: { 'user-list': 'empty' },
  modifiers: { rtl: true },
});
```

New provider props: `routeKey` (clear reports when it changes) and `overlay={false}` (run without the panel).

## `StateFlipProvider` options

| Prop                | Purpose                                                         |
| ------------------- | --------------------------------------------------------------- |
| `enabled`           | Turn StateFlip off without removing the provider.               |
| `shortcut`          | Key chord (e.g. `ctrl+shift+u`, `alt+shift+s`).                 |
| `persist`           | `localStorage` + URL sync.                                      |
| `defaultOpen`       | Open overlay on mount.                                          |
| `routeKey`          | Clears accessibility and coverage reports when it changes.      |
| `overlay`           | `false` runs StateFlip without the panel (Storybook uses this). |
| `network.slowDelay` | Slow-mode delay (ms).                                           |
| `network.failMode`  | `reject` or `500` for global fail mode.                         |

In production, or when `enabled={false}`, children render with **no overlay** and **no modifiers**.

---

## Production safety & SSR

- **`NODE_ENV === 'production'`** — overlay reference guarded for tree-shaking; `sideEffects: false`.
- **`stateflip/noop`** — same API, zero behavior; alias in Vite/webpack for smallest prod bundle.
- **`npm run check:prod`** — fails CI if minified prod bundle contains overlay code.
- **SSR-safe** — no `window` / `document` during render; `"use client"` on the React entry.

---

## Tooling in this repo

| Item           | What it is                                                                         |
| -------------- | ---------------------------------------------------------------------------------- |
| **Playground** | Vite “Team dashboard” with mock API, `Ctrl+Shift+U`, stress-friendly sample UI.    |
| **Vitest**     | Unit/integration tests (store, persistence, modifiers, overlay, prod bundle, SSR). |
| **CI**         | Lint, typecheck, test, build, prod check, size budget on Node 20/22.               |
| **Changesets** | Versioning and changelog workflow.                                                 |

---

## Public exports (summary)

**Components / hooks:** `StateFlipProvider`, `useUIState`, `StateBoundary`

**Types:** `UIStateName`, `Modifiers`, `NetworkRule`, `NetworkAction`, `DataStress`, `ViewportPreset`, `ZoomLevel`, `AppLocale`, `CpuThrottle`, `FontScale`, `NetworkMode`, and related option types.

**Production entry:** `stateflip/noop`

---

## Known limitations

- Network patches apply after modifiers start; in-flight requests are unaffected.
- Locale does not override hardcoded locale strings in your source.
- Long text / German text target **text nodes**, not `placeholder` or `aria-label`.
- CPU throttle is a **hint**, not browser DevTools throttling.
- Dark mode toggle does not rewrite every CSS `@media` block in your app.

---

## Roadmap (not yet shipped)

- **v0.3 (shipped):** accessibility checks, coverage, scenarios, test export, framework plugins.
- **Planned:** missing-image stress, Remix plugin.

For install, quick start, and comparison with Storybook / MSW, see [README.md](./README.md).
