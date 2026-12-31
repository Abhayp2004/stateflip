<div align="center">

<img src="docs/images/logo.svg" alt="StateFlip logo" width="112" height="112" />

# StateFlip

**Flip any React component into loading, empty, error, RTL and other edge-case UI states with one keyboard shortcut.**

No stories, in your real app, one shortcut.

[Website](https://stateflip.xyz) · [Docs](https://stateflip.xyz/docs) · [Live playground](https://stateflip.xyz/playground) · [Changelog](./CHANGELOG.md)

</div>

Press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>U</kbd> inside your running app and a small overlay lists every component on screen. Pick **Loading**, **Empty**, **Error** or **Partial** for any of them, or flip the whole page to **right-to-left**, **long text**, **bigger fonts**, or a **slow / failing network**. It runs on your real routes with your real data, and the overlay disappears completely from production builds.

<p align="center">
  <img src="docs/images/panel.png" alt="The StateFlip panel, with three components, state buttons for UserList, and global controls for right to left, long text, font scale and fetch" width="360" />
  <br />
  <sub>The panel in the <a href="https://stateflip.xyz/playground">live playground</a>. The overlay in your app has the same core controls, plus the ones listed under <a href="#features">Features</a>.</sub>
</p>

## Contents

- [Install](#install)
- [Quick start](#quick-start)
- [Features](#features): [component states](#component-states), [global modifiers](#global-modifiers), [stress testing](#stress-testing), [accessibility and workflow](#accessibility-and-workflow), [edge-case matrix](#edge-case-matrix)
- [Sharing a broken state](#sharing-a-broken-state)
- [API](#api)
- [Framework setup](#framework-setup)
- [Production](#production)
- [How it compares](#how-it-compares)
- [Limitations](#limitations)
- [Roadmap](#roadmap)
- [Local development](#local-development)

## Install

```bash
npm install --save-dev stateflip
```

React 18 or 19 is required as a peer dependency. StateFlip has no other runtime dependencies. For the accessibility checks, also install `axe-core`:

```bash
npm install --save-dev axe-core
```

## Quick start

**1. Wrap your app once.**

```tsx
import { StateFlipProvider } from 'stateflip';

createRoot(root).render(
  <StateFlipProvider enabled={process.env.NODE_ENV !== 'production'}>
    <App />
  </StateFlipProvider>,
);
```

**2. Pass a component's data through `useUIState`.**

```tsx
import { useUIState } from 'stateflip';

function UserList() {
  const query = useUsers(); // React Query, SWR, fetch, anything
  const { loading, error, data } = useUIState('UserList', {
    loading: query.isLoading,
    error: query.error,
    data: query.data,
  });

  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  if (!data?.length) return <EmptyState />;
  return <List users={data} />;
}
```

**3. Press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>U</kbd>.** Pick a state. That's it.

Don't want to touch a component? Wrap it instead:

```tsx
import { StateBoundary } from 'stateflip';

<StateBoundary id="Cart" loading={<Spinner />} empty={<EmptyCart />} error={<ErrorBox />}>
  <Cart />
</StateBoundary>;
```

Using Next.js, React Router or Storybook? See [Framework setup](#framework-setup).

## Features

Everything here lives in the overlay panel.

### Component states

| State       | What your component receives                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------ |
| **Real**    | Your values, untouched (this is the `success` state).                                                              |
| **Loading** | `loading: true`, `data: undefined`, error cleared.                                                                 |
| **Empty**   | `data` becomes `[]`, `{}`, `''` or `null` to match the real data's shape (or `mocks.empty`).                       |
| **Error**   | `loading: false`, `error` set to `mocks.error`, the real error, or `new Error('StateFlip: forced error in "id"')`. |
| **Partial** | `data` trimmed to its first item (arrays) or first key (objects), or `mocks.partial`.                              |

Cleared values keep `null` when your real value was `null`, so `error !== null` checks keep working.

### Global modifiers

| Modifier       | What it does                                                                                                                                                                                                                                                                | Cleanup                                              |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| **RTL**        | Sets `dir="rtl"` on `<html>`.                                                                                                                                                                                                                                               | Restores the original `dir`, or removes it.          |
| **Long text**  | Pseudo-localizes every visible text node about 40% longer (`Save` becomes `Saavee~~`) and keeps padding new text through a `MutationObserver`. Skips the overlay, inputs, textareas, selects, scripts, styles, contenteditable and anything marked `data-stateflip-ignore`. | Restores every original string exactly.              |
| **Font scale** | 100%, 125% or 150% root font size, on top of whatever size your app already sets.                                                                                                                                                                                           | Restores the original inline `font-size`.            |
| **Network**    | Wraps `window.fetch` and `XMLHttpRequest`. **Slow** delays every request (3 s by default, abortable). **Fail** rejects like a dropped connection, or returns a 500 when `failMode: '500'`. URL rules override this for matching URLs.                                       | Puts the original `fetch` and `XMLHttpRequest` back. |

The overlay lives in a Shadow DOM, so none of these modifiers affect it.

### Stress testing

These controls are included in share links. Null and text stress preserve common identifier and asset fields.

| Control                | What it does                                                                                                                                                                                                            |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **URL rules**          | Match a pattern (`*` wildcard, or a substring such as `/api/users`). Per match: delay, HTTP 500, timeout, empty body, or malformed JSON. Applies to `fetch` and XHR. A matching rule wins over the global Network mode. |
| **Data stress**        | Rewrites `data` from `useUIState`: 0 items, 1 item, 1,000 items, null fields, emoji, or very long words. A per-component Loading / Empty / Error / Partial state wins over this.                                        |
| **Layout**             | Viewport presets (mobile 390, tablet 768, desktop 1280) that also drive `@media` width rules, zoom from 100% to 200%, and red outlines on clipped overflow.                                                             |
| **Preferences**        | Dark mode (`color-scheme` plus `prefers-color-scheme` for JS), high contrast, reduced motion (animations forced off), and forced colors (black surfaces, white text, yellow controls).                                  |
| **Locale**             | Default locale for `Intl` dates and numbers, `toLocaleString()` and `navigator.language` when the caller does not pass one: `en-US`, `de-DE`, `ja-JP`, `ar-EG`.                                                         |
| **German-length text** | Expands visible text about 30% (`Save` becomes `Saveen`). While it is on, it replaces Long text.                                                                                                                        |
| **Slow device**        | CPU 4× / 6× burns time on the main thread each frame (a hint, not DevTools throttling). Skeleton timing records how long `aria-busy` or `.skeleton` nodes stay up and flags flashes under 100 ms or stalls over 3 s.    |

### Accessibility and workflow

| Feature                 | What it does                                                                                                                                                                                                                                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Accessibility check** | Runs [axe-core](https://github.com/dequelabs/axe-core) (rule-based, no AI) with your current states forced: contrast, missing labels and names, plus focus-order and keyboard-trap checks. Hover an issue to outline the element. Install `axe-core` as a dev dependency; it loads only when you click the button. |
| **Reaction outlines**   | Pick a state and StateFlip forces it on each component in turn. Green outline: the markup changed. Red dashed: the component ignores it.                                                                                                                                                                           |
| **Coverage report**     | A table of which components handle `empty` and `error`, with gaps and unmeasured states listed, and a copy-as-Markdown button. Components need a `data-stateflip-id` element; `StateBoundary` adds one.                                                                                                            |
| **Scenarios**           | Save "RTL + empty + slow network" under a name and replay it with one click. Stored in `localStorage`.                                                                                                                                                                                                             |
| **Test export**         | Copy a scenario as a Playwright test, a Cypress test, or a Storybook story.                                                                                                                                                                                                                                        |

The keyboard checks move focus briefly while they run, and reaction probing flips states for about a second, so run them on a dev page, not mid-edit.

### Edge-case matrix

One sweep forces every registered component into each state it offers, under five condition presets: RTL, 150% font, mobile (390 px), long text and dark mode. It then reports what broke per combination.

- **What it checks:** clipped and spilling text on every cell, plus axe's `color-contrast` rule on dark mode cells.
- **What you can do with it:** choose a cell to apply that combination to the live page, or copy the matrix as Markdown with a reproduce link per failure.
- **What it needs:** a `data-stateflip-id` element, which `StateBoundary` adds. Keep it on screen in every state. Cells without one show `?` (not measured) rather than counting as clean.

High contrast is deliberately not a preset: it is implemented as a CSS `filter`, which axe cannot see through.

## Sharing a broken state

**Copy share link** puts the current overrides and modifiers into a compact `?uistate=` URL param. Anyone opening that link (with StateFlip enabled) sees exactly the same state. The URL param wins over `localStorage`. The panel's badge stays visible while anything is forced, so nobody forgets.

On `localhost` (or another local dev host), the button copies a path instead of a full URL — `/people?uistate=…` rather than `http://localhost:3000/people?uistate=…` — because that port is yours alone; a teammate running the same app would just get a dead link. Paste it after their own dev URL. Away from local hosts (including LAN addresses, which a teammate on the same network can genuinely open) it copies the absolute URL. The status text tells you which form you got.

## API

### `<StateFlipProvider>`

| Prop          | Type                                                   | Default                                   |
| ------------- | ------------------------------------------------------ | ----------------------------------------- |
| `enabled`     | `boolean`                                              | `true`                                    |
| `shortcut`    | `string`                                               | `"ctrl+shift+u"`                          |
| `network`     | `{ slowDelay?: number; failMode?: 'reject' \| '500' }` | `{ slowDelay: 3000, failMode: 'reject' }` |
| `persist`     | `boolean`                                              | `true`                                    |
| `defaultOpen` | `boolean`                                              | `false`                                   |
| `routeKey`    | `string`                                               | —                                         |
| `overlay`     | `boolean`                                              | `true`                                    |

- `shortcut` accepts `ctrl`, `shift`, `alt` / `option`, `meta` / `cmd` plus one key, e.g. `"alt+shift+s"`. It never fires while you are typing in an input, textarea, select or contenteditable element. <kbd>Esc</kbd> closes the panel.
- `persist` saves forced states to `localStorage` (`stateflip:v1`) and reads `?uistate=` share links.
- `routeKey` identifies the current screen (usually the pathname). When it changes, the accessibility and coverage reports are cleared, because they describe one screen. The `stateflip/next-app` and `stateflip/react-router` wrappers set it for you.
- `overlay` set to `false` runs StateFlip without the panel, for when something else drives it (the Storybook decorator does this).
- When `enabled` is `false`, or `NODE_ENV` is `"production"`, the provider renders only its children.

### `useUIState(id, values, options?)`

```ts
function useUIState<T extends { loading?: boolean; error?: unknown; data?: unknown }>(
  id: string,
  values: T,
  options?: {
    label?: string; // name shown in the overlay, defaults to id
    states?: UIStateName[]; // states to offer, defaults to all
    mocks?: { empty?: Data; error?: unknown; partial?: Data };
  },
): T;
```

Returns `values` untouched (the same object) unless a state is forced. Any extra keys you pass, such as `refetch`, come back unchanged. The forced values are memoized, so effects that depend on `data` or `error` don't re-run every render.

- **Ids** identify a component in the overlay and in share links. Several mounted instances can share an id; they're listed once with a count and flip together.
- **StrictMode** double mounts are handled; each instance registers once.

### `<StateBoundary>`

| Prop                                      | Type         |
| ----------------------------------------- | ------------ |
| `id`                                      | `string`     |
| `label`                                   | `string?`    |
| `loading` / `empty` / `error` / `partial` | `ReactNode?` |
| `children`                                | `ReactNode`  |

Only states you pass a fallback for are offered in the overlay. While a state is forced, the fallback replaces the children, so the children unmount and mount again when you switch back to Real. StateBoundary wraps its content in a `display: contents` element. That element has no layout effect, and the overlay uses it to outline the component when you hover its row. You can get the same hover outline for any element by adding `data-stateflip-id="YourId"` to it.

## Framework setup

### Vite

Strips StateFlip from production builds.

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import { stateflip } from 'stateflip/vite';

export default defineConfig({ plugins: [stateflip()] });
```

### Next.js

The config wrapper swaps in the no-op version for `next build`, with webpack and Turbopack.

```js
// next.config.mjs
import { withStateFlip } from 'stateflip/next';

export default withStateFlip({ reactStrictMode: true });
```

With the App Router, import the provider from `stateflip/next-app` to clear reports when the pathname changes. Put it in a client component such as `app/providers.tsx`:

```tsx
'use client';
import { StateFlipProvider } from 'stateflip/next-app';
```

Server rendering is safe: nothing touches `window` or `document` during render, and the build ships with a `"use client"` directive.

### React Router

Use this provider inside your router, so reports clear when the location changes.

```tsx
import { StateFlipProvider } from 'stateflip/react-router';
```

### Storybook

```tsx
// .storybook/preview.tsx
import { withStateFlip } from 'stateflip/storybook';

export const decorators = [withStateFlip];
```

```tsx
// UserList.stories.tsx
import { scenarioStory, stateStories } from 'stateflip/storybook';

export const { Loading, Empty, Error } = stateStories('UserList', [
  'loading',
  'empty',
  'error',
]);
export const Arabic = scenarioStory('RTL + empty', {
  overrides: { UserList: 'empty' },
  modifiers: { rtl: true },
});
```

## Production

StateFlip is built to vanish from production. There are two levels:

1. **Automatic.** The provider checks `process.env.NODE_ENV === 'production'` inline, so bundlers remove the overlay, modifiers and persistence code. About 2 kB (gzipped) of code remains, which returns your values untouched. No overlay, listeners or patches are ever created.
2. **No-op build (recommended).** Replace `stateflip` with `stateflip/noop`, which has the same API, does nothing and is about 0.2 kB gzipped. The [Vite](#vite) and [Next.js](#nextjs) plugins do this for you.

With plain webpack, add the alias yourself:

```js
// webpack.config.js
if (isProd) config.resolve.alias['stateflip$'] = 'stateflip/noop';
```

The repo's `npm run check:prod` script bundles an app against `dist` with `NODE_ENV=production` and fails if any overlay code is left. CI runs it on every pull request and every push to `main`.

## How it compares

|                                             |              StateFlip               |       Storybook        |            MSW             |     React DevTools      |
| ------------------------------------------- | :----------------------------------: | :--------------------: | :------------------------: | :---------------------: |
| Runs in your real app and routes            |                  ✅                  | ❌ (isolated stories)  |             ✅             |           ✅            |
| No per-state setup to write                 |                  ✅                  | ❌ (a story per state) |  ❌ (a handler per case)   |           ✅            |
| Force loading / empty / error per component |                  ✅                  |           ✅           | Indirectly, via responses  | Manual prop/state edits |
| RTL, long text, font scale                  |                  ✅                  |       Via addons       |             ❌             |           ❌            |
| Slow / failing network                      | ✅ (`fetch` and XHR, plus URL rules) |       Via addons       | ✅ (per URL, more precise) |           ❌            |
| Shareable link to a broken state            |                  ✅                  |           ✅           |             ❌             |           ❌            |

They work well together: Storybook for building components in isolation, MSW for precise API mocking in tests, React DevTools for inspecting props, and StateFlip for checking the real screen against every edge case.

## Limitations

- Accessibility checks need `axe-core` installed, and cover the rendered page only. Passing axe does not mean the page is accessible.
- Reaction probing compares rendered markup, so a component that changes only through CSS or canvas looks like it ignores a state.
- URL rules and the global network mode patch `fetch` and `XMLHttpRequest` only after the modifier turns on. Requests already in flight are unchanged.
- Viewport presets do not change `vw` units, `window.innerWidth`, stylesheets from other domains, or `matchMedia` objects created before you picked the preset.
- Locale switching affects `Intl` calls that omit a locale. A hardcoded `'en-US'` stays English.
- CPU throttle stalls the page's main thread. It does not change Chromium's CPU throttling multiplier.
- Long text and German-length text pad text nodes, not `placeholder` or `aria-label` attributes.

## Roadmap

- **v0.2 (shipped):** URL-pattern network rules, data and layout stress, theme and locale toggles, German-length text, CPU hint, skeleton timings.
- **v0.3 (shipped):** accessibility checks, reaction outlines, coverage report, saved scenarios, test export, and the Vite, Next.js, React Router and Storybook integrations.
- **v0.4 (shipped):** edge-case matrix, and share links that work on any teammate's dev server.
- **Planned:** headless matrix run for CI, missing-image stress, Remix plugin.

## Local development

```bash
git clone https://github.com/Abhayp2004/stateflip && cd stateflip
npm install
npm run dev
```

It opens a fake "Team dashboard". The stats header deliberately breaks under Long text, and the profile card deliberately breaks under RTL.

## Contributing

Bug reports, ideas and pull requests are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

[MIT](./LICENSE) © Abhay Parekh
