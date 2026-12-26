# How to use StateFlip

StateFlip is for frontend and UI developers building **React** apps who want to see **loading, empty, error, partial, RTL, slow network**, and similar states **inside the real app**, without writing Storybook stories for every edge case.

**Default shortcut:** <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>U</kbd>

For the full API and feature list, see [README.md](./README.md) and [FEATURES.md](./FEATURES.md). The repo **playground** (`npm run dev` at the package root) demonstrates everything below.

---

## One-time setup (about 2 minutes)

### 1. Install

```bash
npm install --save-dev stateflip
```

For accessibility checks in the panel, also install axe-core:

```bash
npm install --save-dev axe-core
```

React 18 or 19 is required as a peer dependency.

### 2. Wrap your app (dev only)

```tsx
import { StateFlipProvider } from 'stateflip';

<StateFlipProvider enabled={process.env.NODE_ENV !== 'production'}>
  <App />
</StateFlipProvider>;
```

### 3. Wire components

Pick one pattern per screen:

| Pattern                                             | When to use                                                                      |
| --------------------------------------------------- | -------------------------------------------------------------------------------- |
| `useUIState('UserList', { loading, error, data })`  | You already have `loading` / `error` / `data` from fetch, React Query, SWR, etc. |
| `<StateBoundary id="Cart" empty={...} error={...}>` | You do not want to change the child; wrap it and pass fallbacks.                 |

Use a **stable `id`** per logical UI block (same id in the overlay and in share links).

**Example with a hook:**

```tsx
import { useUIState } from 'stateflip';

function UserList() {
  const query = useUsers();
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

**Example with a boundary:**

```tsx
import { StateBoundary } from 'stateflip';

<StateBoundary id="Cart" loading={<Spinner />} empty={<EmptyCart />} error={<ErrorBox />}>
  <Cart />
</StateBoundary>;
```

### 4. Production

StateFlip does nothing in **production** builds when the provider is gated with `NODE_ENV`, or when you alias `stateflip` → `stateflip/noop` (see [Framework integrations](#framework-integrations) below).

---

## Day-to-day development workflow

1. Open the app in the browser on any route you care about.
2. Press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>U</kbd> (shortcut is configurable on `StateFlipProvider`).
3. The **StateFlip** panel opens in a Shadow DOM so it does not fight your app CSS.
4. **Search** components, then for each row choose **Real**, **Loading**, **Empty**, **Error**, or **Partial**.
5. Scroll the panel for **global** controls:
   - **RTL**, long text, **font 125% / 150%**
   - **Network:** slow or fail globally, or **URL rules** (delay, 500, timeout, empty or malformed body) for `fetch` and XHR
   - **Data stress**, **viewport / zoom / overflow highlights**
   - **Dark mode**, high contrast, reduced motion, forced colors
   - **Locale**, German-length text, **CPU hint**, skeleton timing
6. **Hover** a component row to **outline** it on the page (`data-stateflip-id` or `StateBoundary`).
7. **Reset all** or set **Real** per component when you are done.
8. Press <kbd>Esc</kbd> to close the panel. A small **badge** appears when something is still forced.

The shortcut **does not fire** while focus is in an `input`, `textarea`, `select`, or `contenteditable` element.

---

## Sharing a broken UI

1. Force the states and modifiers you want.
2. Click **Copy share link** (or copy from the fallback field if the clipboard is blocked).
3. The link includes **`?uistate=...`**. Teammates need StateFlip enabled in **their** dev app to hydrate from it.
4. With **`persist`** (default `true`), choices are also stored in **`localStorage`** (`stateflip:v1`) across reloads.

---

## Workflow and accessibility (v0.3)

These controls live in the same overlay panel.

| Goal                                      | What to do                                                                                                                                            |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Check accessibility with states forced    | **Run accessibility check** — axe-core plus focus-order and keyboard-trap heuristics; hover issues to highlight nodes. Requires `axe-core` installed. |
| See which components handle empty / error | **Run coverage report** — table and gap list; **Copy report** for Markdown.                                                                           |
| Visual pass for one state                 | Choose a state, then **Show outlines** — green = markup changed, red dashed = ignores.                                                                |
| Save a combination                        | **Save current** (e.g. “RTL + empty + slow network”), then **Replay** with one click later.                                                           |
| Export as a test                          | **Playwright**, **Cypress**, or **Story** on the current panel state or a saved scenario.                                                             |

**Notes:**

- Reaction and coverage compare **rendered HTML** inside `[data-stateflip-id]` markers. `StateBoundary` adds one; you can add markers manually.
- Probing briefly flips states per component; run accessibility and coverage on a dev page, not while you are mid-edit.
- On route changes, accessibility and coverage reports clear automatically if you use **`routeKey`** (built into the Next.js and React Router wrappers).

---

## Framework integrations

| Stack            | What you add                                                                                                                                                                |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vite**         | `import { stateflip } from 'stateflip/vite'` in `vite.config` — aliases to `stateflip/noop` on production build.                                                            |
| **Next.js**      | `import { withStateFlip } from 'stateflip/next'` in `next.config`; `StateFlipProvider` from `stateflip/next-app` (reports reset on pathname change).                        |
| **React Router** | `StateFlipProvider` from `stateflip/react-router` inside your router.                                                                                                       |
| **Storybook**    | `import { withStateFlip, stateStory, scenarioStory } from 'stateflip/storybook'` — decorator plus story helpers; use `parameters.stateflip` or `stateStory('id', 'empty')`. |

---

## What StateFlip helps you avoid

- Testing edge cases only in Storybook while routing, data, and layout differ in the app.
- Manually mocking network or RTL in devtools for every bug report.
- Shipping components that never render **empty** or **error** — the coverage report surfaces gaps.
- Losing repro steps — scenarios and share links encode the exact combination of states and modifiers.

---

## Mental model

**Register components → run the app → <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>U</kbd> → force states and page conditions → share or export → ship with zero StateFlip in production.**
