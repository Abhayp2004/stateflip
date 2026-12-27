# stateflip

## 0.4.0

### Minor Changes

- 60cdb99: Add the edge-case matrix: sweep every registered component across its offered
  states and five condition presets (RTL, 150% font, mobile, long text, dark mode),
  flagging clipped layout per combination and running an axe contrast check on the
  dark-mode cells. Each component also gets a Real row, which clears the override so the
  sweep measures your actual content rather than only its fallbacks. Choose a cell to
  apply that combination to the page, or copy the matrix as Markdown with a reproduce
  link per failure.

### Patch Changes

- 55d2c5b: Restyle the Shadow DOM overlay to match the StateFlip website and playground: editorial light/dark surfaces, signal orange accent, hairline chrome, StateFlip mark, and mono controls.

## 0.3.0

### Minor Changes

- Accessibility check with `axe-core` (optional peer dependency) plus focus-order and keyboard-trap heuristics, run with your forced states applied.
- Reaction outlines and a coverage report showing which components react to, or ignore, each state; copy as Markdown.
- Scenarios: save a combination of states and modifiers, replay in one click, and export as a Playwright test, Cypress test, or Storybook story.
- New entries: `stateflip/vite`, `stateflip/next`, `stateflip/next-app`, `stateflip/react-router`, `stateflip/storybook`.
- New provider props `routeKey` and `overlay`.
- Build now uses shared chunks so every entry shares one store context. Size budget for the dev entry is 32 kB gzip.

## 0.2.0

### Minor Changes

- URL-pattern network rules for `fetch` and `XMLHttpRequest`: delay, 500, timeout, empty body, or malformed JSON.
- Data stress (0, 1, or 1,000 items, null fields, emoji, long words), layout stress (viewport, zoom to 200%, overflow outlines), and preference toggles (dark mode, high contrast, reduced motion, forced colors).
- Locale switching for default `Intl` dates and numbers, German-length text, a CPU throttle hint, and skeleton timing checks.
- Locale also covers `Date`/`Number` `toLocale*` and `navigator.languages`, and remounts the app on change so render-time formatting updates.
- Zoom scales page content only, never the overlay. Overflow outlines refresh every second while enabled.
- Emulated media queries notify `change` listeners; preferences left off report the real browser value.
- XHR rules forward `responseType`, `timeout`, and `withCredentials`, and parse forced bodies when `responseType` is `json`. A blank URL pattern matches nothing.

## 0.1.0

### Minor Changes

- Initial release. `StateFlipProvider`, `useUIState` and `StateBoundary`; a Shadow DOM overlay
  opened with Ctrl+Shift+U that forces loading, empty, error and partial states per component;
  global RTL, long text, font scale and network (slow / fail) modifiers; localStorage
  persistence and `?uistate=` share links; a `stateflip/noop` entry for production.
