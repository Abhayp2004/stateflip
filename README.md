# StateFlip

**Flip any React component into loading, empty, error, RTL and other edge-case UI states with one keyboard shortcut.**

No stories, in your real app, one shortcut.

<!-- TODO: replace with a recording of the playground -->

![StateFlip demo](https://placehold.co/960x540?text=StateFlip+demo+GIF)

Press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>U</kbd> inside your running app and a small overlay lists every component on screen. Pick **Loading**, **Empty**, **Error** or **Partial** for any of them, or flip the whole page to **right-to-left**, **long text**, **bigger fonts**, or a **slow / failing network**. It runs on your real routes with your real data, and it disappears completely from production builds.

## Install

```bash
npm install --save-dev stateflip
```

React 18 or 19 is required as a peer dependency. StateFlip has no other runtime dependencies.

## Quick start (30 seconds)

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

## States

| State       | What your component receives                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------ |
| **Real**    | Your values, untouched (this is the `success` state).                                                              |
| **Loading** | `loading: true`, `data: undefined`, error cleared.                                                                 |
| **Empty**   | `data` becomes `[]`, `{}`, `''` or `null` to match the real data's shape (or `mocks.empty`).                       |
| **Error**   | `loading: false`, `error` set to `mocks.error`, the real error, or `new Error('StateFlip: forced error in "id"')`. |
| **Partial** | `data` trimmed to its first item (arrays) or first key (objects), or `mocks.partial`.                              |

Cleared values keep `null` when your real value was `null`, so `error !== null` checks keep working.

## Global modifiers

| Modifier       | What it does                                                                                                                                                                                                                                                                | Cleanup                                              |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| **RTL**        | Sets `dir="rtl"` on `<html>`.                                                                                                                                                                                                                                               | Restores the original `dir`, or removes it.          |
| **Long text**  | Pseudo-localizes every visible text node about 40% longer (`Save` becomes `Saavee~~`) and keeps padding new text through a `MutationObserver`. Skips the overlay, inputs, textareas, selects, scripts, styles, contenteditable and anything marked `data-stateflip-ignore`. | Restores every original string exactly.              |
| **Font scale** | 100%, 125% or 150% root font size, on top of whatever size your app already sets.                                                                                                                                                                                           | Restores the original inline `font-size`.            |
| **Network**    | Wraps `window.fetch` and `XMLHttpRequest`. **Slow** delays every request (3 s by default, abortable). **Fail** rejects like a dropped connection, or returns a 500 when `failMode: '500'`. URL rules override this for matching URLs.                                       | Puts the original `fetch` and `XMLHttpRequest` back. |

The overlay lives in a Shadow DOM, so none of these modifiers affect it.

## Deeper testing (v0.2)

These controls are in the same overlay and are included in share links. Null and text stress preserve common identifier and asset fields.

| Control                | What it does                                                                                                                                                                                                            |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **URL rules**          | Match a pattern (`*` wildcard, or a substring such as `/api/users`). Per match: delay, HTTP 500, timeout, empty body, or malformed JSON. Applies to `fetch` and XHR. A matching rule wins over the global Network mode. |
| **Data stress**        | Rewrites `data` from `useUIState`: 0 items, 1 item, 1,000 items, null fields, emoji, or very long words. A per-component Loading / Empty / Error / Partial state wins over this.                                        |
| **Layout**             | Viewport presets (mobile 390, tablet 768, desktop 1280) that also drive `@media` width rules, zoom from 100% to 200%, and red outlines on clipped overflow.                                                                                                  |
| **Preferences**        | Dark mode (`color-scheme` plus `prefers-color-scheme` for JS), high contrast, reduced motion (animations forced off), and forced colors.                                                                                |
| **Locale**             | Default locale for `Intl.DateTimeFormat` and `Intl.NumberFormat` when the caller does not pass one: `en-US`, `de-DE`, `ja-JP`, `ar-EG`.                                                                                 |
| **German-length text** | Expands visible text about 30% (`Save` becomes `Saveen`). While it is on, it replaces Long text.                                                                                                                        |
| **Slow device**        | CPU 4× / 6× burns time on the main thread each frame (a hint, not DevTools throttling). Skeleton timing records how long `aria-busy` or `.skeleton` nodes stay up and flags flashes under 100 ms or stalls over 3 s.    |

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

## Edge-case matrix (v0.4)

One sweep forces every registered component into each state it offers, under five
condition presets — RTL, 150% font, mobile (390 px), long text and dark mode — and
reports what broke per combination. Clipped and spilling text is checked on every cell; dark
mode cells also run axe's `color-contrast` rule.

Choose a cell to apply that combination to the live page, or copy the matrix as
Markdown with a reproduce link per failure. High contrast is deliberately not a
preset: it is implemented as a CSS `filter`, which axe cannot see through.

Measurement needs a `data-stateflip-id` element, which `StateBoundary` adds. A
component without one is reported as not measured rather than counted as clean. If the
element is missing only in some states, those cells show `?`, so keep it in every state.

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

## Sharing a broken state

**Copy share link** puts the current overrides and modifiers into a compact `?uistate=` URL param. Anyone opening that link (with StateFlip enabled) sees exactly the same state. The URL param wins over `localStorage`. The panel's badge stays visible while anything is forced, so nobody forgets.

On `localhost` (or another local dev host), the button copies a path instead of a full URL — `/people?uistate=…` rather than `http://localhost:3000/people?uistate=…` — because that port is yours alone; a teammate running the same app would just get a dead link. Paste it after their own dev URL. Away from local hosts (including LAN addresses, which a teammate on the same network can genuinely open) it copies the absolute URL as before, and the status text tells you which form you got.

## Production

StateFlip is built to vanish from production.

1. **Automatic:** the provider checks `process.env.NODE_ENV === 'production'` inline. Bundlers constant-fold it, so the overlay, modifiers and persistence code are tree-shaken out. The package is marked `sideEffects: false`. What remains is about 1 kB of hook code that returns your values untouched. No overlay, listeners or patches are ever created.
2. **Zero bytes (recommended):** alias `stateflip` to `stateflip/noop` in production builds. The noop entry has the same API and does nothing.

```ts
// vite.config.ts
export default defineConfig(({ mode }) => ({
  resolve: {
    alias:
      mode === 'production'
        ? [{ find: /^stateflip$/, replacement: 'stateflip/noop' }]
        : [],
  },
}));
```

```js
// webpack.config.js / next.config.js (webpack)
if (isProd) config.resolve.alias['stateflip$'] = 'stateflip/noop';
```

The repo's `npm run check:prod` script bundles an app against `dist` with `NODE_ENV=production` and fails if any overlay code is left. CI runs it on every push.

**SSR / Next.js:** nothing touches `window` or `document` during render, and the build ships with a `"use client"` directive. Put the provider in a client component such as `app/providers.tsx`.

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
- Locale switching affects `Intl` calls that omit a locale. A hardcoded `'en-US'` stays English.
- CPU throttle stalls the page's main thread. It does not change Chromium's CPU throttling multiplier.
- Long text and German-length text pad text nodes, not `placeholder` or `aria-label` attributes.

## Roadmap

- **v0.2 (shipped):** URL-pattern network mocks for fetch and XHR, data and layout stress, theme and locale toggles, German-length text, CPU hint, skeleton timings.
- **v0.3 (shipped):** axe-core accessibility checks, reaction outlines, coverage report, saved scenarios, Playwright/Cypress/Storybook export, Vite, Next.js, React Router and Storybook plugins.
- **Planned:** missing-image stress, Remix plugin.

## Playground

```bash
git clone https://github.com/Abhayp2004/stateflip && cd stateflip
npm install
npm run dev
```

It opens a fake "Team dashboard". The stats header deliberately breaks under Long text, and the profile card deliberately breaks under RTL.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

[MIT](./LICENSE) © Abhay Parekh
