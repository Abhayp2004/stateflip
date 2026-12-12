# Contributing to StateFlip

Thanks for helping! Bug reports, ideas and pull requests are all welcome.

## Setup

```bash
npm install
npm run dev        # playground at http://localhost:5173 using the library from src/
```

## Before opening a PR

```bash
npm run lint
npm run typecheck
npm test
npm run build && npm run check:prod && npm run size
```

CI runs the same checks on Node 20 and 22, and against React 18 and 19.

## Layout

- `src/core`: the external store, state transforms and persistence (framework-free)
- `src/react`: provider, `useUIState`, `StateBoundary`
- `src/overlay`: the Shadow DOM panel
- `src/modifiers`: RTL, long text, font scale and network, each with `apply()` / `cleanup()`
- `src/noop.tsx`: the production stand-in
- `playground/`: the Vite demo app
- `tests/`: Vitest + React Testing Library

## Ground rules

- **No runtime dependencies** besides React.
- **Production safety comes first.** Overlay, modifier and persistence code must only be reachable from `ActiveProvider`. Keep module-level code free of side effects so it tree-shakes. `tests/bundle.test.ts` and `npm run check:prod` enforce this.
- **Every modifier must restore the page exactly.** Add a test that checks the DOM (or `fetch`) is byte-for-byte back to normal after `cleanup()`.
- **No `window` / `document` access during render** (SSR).
- Keep the overlay keyboard accessible, with labels and visible focus.

## Releasing

Add a changeset to any user-facing PR:

```bash
npx changeset
```

Maintainers release with `npx changeset version` followed by `npm run release`.
