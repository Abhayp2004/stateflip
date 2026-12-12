# stateflip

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
