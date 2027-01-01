# StateFlip features

StateFlip is an open-source React dev-tool npm package. It lets you force UI states and page-wide conditions inside your **running app** (real routes, real layout), then share that exact view via URL.

**Default shortcut:** <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>U</kbd> (configurable).

**Current package version:** 0.3.0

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
- **Workflow sections (v0.3)** — **Scenarios**, **Accessibility**, and **Reactions and coverage** below the global modifiers (same panel, same Shadow DOM).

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
- **`StateBoundary`** renders a marker with `display: contents` so layout is unchanged.
- **Reaction probing and coverage** compare markup inside markers; if a marker only exists in some states (e.g. a loading skeleton), those states can still show **reacts** when the marker appears or disappears.

---

## Persistence & sharing

- **`localStorage`** key `stateflip:v1` when `persist` is enabled on `StateFlipProvider`.
- **`?uistate=`** URL parameter — compact base64url encoding of overrides + modifiers.
- **URL wins** over `localStorage` on load.
- Share links include **overrides and all modifiers** (network rules, data stress, layout, preferences, locale, CPU, skeleton flag, etc.).
- **`syncUrlParam`** updates `?uistate=` only when that param is already present (avoids polluting the address bar on every tweak).
- **Scenarios (v0.3)** — named presets in `localStorage` key `stateflip:scenarios:v1` (up to **50** entries; same name replaces case-insensitively).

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
| **Viewport**           | Full, **mobile (390px)**, **tablet (768px)**, **desktop (1280px)** max-width on body; `@media` width rules and `matchMedia` answer for that width. Cross-origin stylesheets, `vw` units, `innerWidth` and `matchMedia` objects created before the preset was picked keep the real width |
| **Zoom**               | **100%** – **200%** in steps; zoom applies to **page content only** (not `stateflip-root` / ignored nodes) |
| **Highlight overflow** | Red fixed outlines on clipped / ellipsis overflow; refreshes on scroll, resize, and periodically while on  |

### Theme & preferences

Simulates user settings for both **DOM attributes/CSS** and **`matchMedia`** (with `change` notifications):

- **Dark mode** — `color-scheme`, `data-stateflip-scheme`, dark `prefers-color-scheme` when enabled; off uses real OS preference.
- **High contrast** — filter + `prefers-contrast: more`.
- **Reduced motion** — animations/transitions minimized + `prefers-reduced-motion: reduce`.
- **Forced colors** — black surfaces, white text and yellow controls + `forced-colors: active`. Transparent layers stay transparent.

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

Development-time workflow tools in the overlay: accessibility while states are forced, which components actually respond, saved combinations, and test snippets. Reports reset when **`routeKey`** changes (built into the Next.js and React Router provider wrappers).

### Accessibility check

- Runs only when you click **Run accessibility check** — [axe-core](https://github.com/dequelabs/axe-core) is an **optional peer dependency** and loads via dynamic `import()` (not shipped inside the package).
- Scans the live DOM with current **overrides and modifiers** applied; overlay host (`stateflip-root`) and `[data-stateflip-ignore]` nodes are excluded from axe.
- **Axe rules (subset):** color contrast; labels and accessible names (buttons, links, images, inputs, selects, ARIA fields/dialogs); scrollable regions; nested interactive controls.
- **Custom heuristics (no axe):**
  - **Focus order** — positive `tabindex`; focus moving upward in the tab order; explicit tabindex overriding natural order.
  - **Keyboard traps** — Tab / Shift+Tab `preventDefault` outside dialogs; open dialogs with no focusable content; focus pulled back when moving to the next control.
- Issues show **kind**, **impact**, message, and selector; hover or focus an issue to **highlight** that element on the page.
- If `axe-core` is missing, the panel shows an install hint instead of failing silently.

### Reaction outlines

- Choose a state (Loading, Empty, Error, Partial) and click **Show outlines**.
- For each registered component, StateFlip temporarily forces that state **alone** (others cleared), waits for render, then compares **innerHTML** of every `[data-stateflip-id="…"]` node vs the natural (Real) markup.
- **Green solid outline + tag** — markup changed (**reacts**).
- **Red dashed outline** — same markup (**ignores**).
- Outlines are **fixed-position** overlays that update on scroll and resize; **Clear outlines** removes them.
- Your forced states are **restored** after probing.

### Coverage report

- **Run coverage report** probes **all offered states** on **all components** (sequential; progress in the status line).
- Table per component: Loading, Empty, Error, Partial — ✓ reacts, ✗ ignores, ? not measured, – not offered.
- **Gaps:** components that **offer** `empty` or `error` but **ignore** them (required states for data UIs).
- **Not measured:** labels of components with **no** `data-stateflip-id` on screen in any probed state.
- **Copy report** — Markdown table plus gap list, suitable for PRs or issues.

### Scenarios

- **Save current** stores today’s overrides + modifiers under a name (max **80** chars); blank name uses an auto suggestion (e.g. `RTL + empty + slow network`: modifiers first, then overrides, then network / stress / viewport / zoom / preferences / locale / CPU).
- **Replay** calls `hydrate` with the saved snapshot (instant full restore).
- **Delete** per scenario; list capped at **50**.
- Export buttons work for the **current** panel state or any **saved** scenario.

### Test export (snippets)

| Target         | Output                                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Playwright** | `test(...)` with `page.goto` to **path + `?uistate=`** (relative to `baseURL`); visibility on `[data-stateflip-id]`; screenshot assertion. |
| **Cypress**    | `cy.visit` with the same relative URL; visibility on the marker’s **first child** (marker uses `display: contents`); `cy.screenshot`.      |
| **Storybook**  | CSF3 `StoryObj` with `parameters.stateflip` — `overrides` plus **modifier diff** vs defaults.                                              |

Snippets assume a dev server where `<StateFlipProvider>` (or Storybook `withStateFlip`) is enabled.

_Run accessibility and coverage on a dev page: keyboard checks move focus briefly; probing cycles states for ~1s per component._

### Edge-case matrix

- **One sweep per component:** forces each registered component into every state it offers, across five preset conditions (RTL, 150% font, mobile, long text, dark mode).
- **Layout clipping detected on all cells;** dark mode cells also run axe's `color-contrast` check; high contrast is excluded (CSS `filter` blocks axe).
- **Click a cell** to apply that combination to the live page; **copy the matrix as Markdown** (each failing cell includes a reproduce link).
- **Needs measurement marker:** components require a visible `data-stateflip-id` element (StateBoundary adds one). Unmarked components show as "not measured" rather than clean.

### Framework plugins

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

| Entry                        | Role                                                                                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`stateflip/vite`**         | `stateflip()` plugin — aliases `stateflip` → `stateflip/noop` on **`vite build`** with `mode: 'production'` (override with `{ strip: true/false }`).    |
| **`stateflip/next`**         | `withStateFlip(config)` — same alias for **webpack** and **Turbopack** during `next build` / `next start`; **`next dev` unchanged**.                    |
| **`stateflip/next-app`**     | `StateFlipProvider` wired with **`usePathname()`** as `routeKey`.                                                                                       |
| **`stateflip/react-router`** | `StateFlipProvider` with **`useLocation().pathname`** as `routeKey`.                                                                                    |
| **`stateflip/storybook`**    | `withStateFlip` decorator, `stateStory`, `stateStories`, `scenarioStory`; uses `ActiveProvider` with `persist={false}` so static Storybook builds work. |

New provider props: **`routeKey`** (clears a11y / reaction / coverage reports on change) and **`overlay={false}`** (modifiers + store without the panel).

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

| Item           | What it is                                                                                            |
| -------------- | ----------------------------------------------------------------------------------------------------- |
| **Playground** | Vite “Team dashboard” with mock API, `Ctrl+Shift+U`, stress-friendly sample UI.                       |
| **Vitest**     | Unit/integration tests (store, persistence, modifiers, overlay, workflow, plugins, prod bundle, SSR). |
| **CI**         | Lint, typecheck, test, build, prod check, size budget on Node 20/22.                                  |
| **Changesets** | Versioning and changelog workflow.                                                                    |

---

## Public exports (summary)

**Components / hooks:** `StateFlipProvider`, `useUIState`, `StateBoundary`

**Types:** `UIStateName`, `Modifiers`, `NetworkRule`, `NetworkAction`, `DataStress`, `ViewportPreset`, `ZoomLevel`, `AppLocale`, `CpuThrottle`, `FontScale`, `NetworkMode`, and related option types.

**Production entry:** `stateflip/noop`

**Workflow / framework (v0.3):** `stateflip/vite`, `stateflip/next`, `stateflip/next-app`, `stateflip/react-router`, `stateflip/storybook`

**Optional peer dependencies:** `axe-core` (accessibility check), `next`, `react-router` (wrappers only)

---

## Known limitations

- Network patches apply after modifiers start; in-flight requests are unaffected.
- Locale does not override hardcoded locale strings in your source.
- Long text / German text target **text nodes**, not `placeholder` or `aria-label`.
- CPU throttle is a **hint**, not browser DevTools throttling.
- Dark mode toggle does not rewrite every CSS `@media` block in your app.
- Accessibility checks need **`axe-core`** installed; they reflect the rendered DOM only (not a substitute for manual testing).
- Reaction / coverage compare **HTML**, not computed styles or canvas — CSS-only or headless changes look like **ignores**.
- Components without a visible `data-stateflip-id` in a given state may show **not measured** for that state even when they handle it elsewhere in the tree.

---

## Roadmap

- **v0.3 (shipped):** axe-core checks, reaction outlines, empty/error coverage, scenarios, Playwright/Cypress/Storybook export, Vite/Next/React Router/Storybook plugins.
- **v0.4 (shipped):** edge-case matrix — states × conditions sweep with per-cell layout and contrast checks.
- **Planned:** headless matrix run for CI, missing-image stress, Remix plugin.

For install, quick start, and comparison with Storybook / MSW, see [README.md](./README.md).
