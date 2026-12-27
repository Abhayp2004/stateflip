# Edge-case matrix

**Status:** approved, not yet implemented
**Target version:** 0.4.0 (minor — new feature on published 0.3.0)

## Problem

StateFlip lets a developer force one component into one state under one set of
conditions, then look at the result. The bugs that reach production live in the
combinations nobody checks by hand: the error state at 150% font, the empty state
in RTL, the partial state at 390 px. That space is combinatorial, so exploring it
manually does not happen.

Every primitive needed to explore it automatically already exists — the component
registry, the force/settle/measure/restore loop in `probeReactions`, the clipped-text
detector in `overflowBoxes`, the axe wrapper in `runA11yCheck`, and share-link
encoding. What is missing is a driver that walks the matrix and a view that reports it.

## Scope

A sweep covers **every registered component × its offered states × five condition
presets**. One button, complete picture, around 8 seconds for a typical page.

Out of scope for this version: headless/CI execution (a separate feature that builds
on this engine), user-defined presets, and real-browser layout verification.

## Condition presets

| Preset | Modifiers | Checks |
| --- | --- | --- |
| RTL | `{ rtl: true }` | overflow |
| 150% font | `{ fontScale: 1.5 }` | overflow |
| Mobile | `{ viewport: 'mobile' }` | overflow |
| Long text | `{ longText: true }` | overflow |
| Dark mode | `{ darkMode: true }` | overflow + axe `color-contrast` |

The first four are layout axes, each catching a distinct failure class. Together they
cover the "looked fine in English LTR at 100%" category. 125% font is omitted because
a layout that survives 150% virtually always survives 125%; tablet and desktop
viewports are omitted because 390 px is where layouts break.

Dark mode is the one color axis, and the only color-ish preset axe can actually
observe: it sets `color-scheme: dark` and makes `prefers-color-scheme: dark` match, so
the app's own dark CSS applies and axe reads genuinely different computed colors.

**High contrast is deliberately excluded.** Its implementation is
`html[data-stateflip-contrast="more"]{filter:contrast(1.35)}`
(`src/modifiers/preferences.ts`), a CSS filter. axe computes contrast from colour
values, so the filter is invisible to it; running axe on those cells would silently
report the unfiltered page. Forced colors would work — it sets real `!important`
colours — but is niche enough to leave out of the default sweep.

Each preset is applied as `{ ...DEFAULT_MODIFIERS, ...preset.modifiers }`, so presets
never compound: cell *n* cannot inherit cell *n−1*'s conditions.

## Data model

Added to `src/workflow/types.ts`:

```ts
export type PresetId = 'rtl' | 'fontScale' | 'viewport' | 'longText' | 'darkMode';

export interface SweepFinding {
  kind: 'overflow' | 'contrast';
  /** CSS-ish path to the element, for pointing at it on the page. */
  selector: string;
  message: string;
}

export interface SweepCell {
  componentId: string;
  state: ForcedState;
  preset: PresetId;
  findings: SweepFinding[];
}

export interface SweepReport {
  ranAt: number;
  presets: readonly PresetId[];
  cells: SweepCell[];
  /** Labels of components with no `data-stateflip-id` on screen in any state. */
  unmeasured: string[];
  /** True when the run was cancelled; `cells` is then partial. */
  cancelled?: boolean;
}
```

Cells store no share link. It is derivable from `(componentId, state, preset)` plus the
static preset table, so `cellShareUrl(cell, href)` computes it on demand rather than
storing 64 base64 strings in the report.

`Reports` in `src/workflow/reports.ts` gains `sweep: SweepReport | null`, cleared on
route change alongside the existing reports.

## Engine

New module `src/workflow/sweep.ts`.

```
runSweep(store, { presets, componentIds, settle, onProgress, signal })
  saved = store.getPersistedState()
  try:
    for component, state, preset:
      if signal.aborted -> mark cancelled, break
      store.hydrate({ overrides: { [id]: state }, modifiers: preset })
      await wait(preset.settle ?? settle)
      findings = clippedIn(id)
      if preset.color: findings.push(...await contrastIn(id))
      cells.push({ componentId: id, state, preset: preset.id, findings })
      onProgress(++done, total)
  finally:
    store.hydrate(saved)
```

Options, all optional except the store: `presets` selects which columns to run
(default: all five); `componentIds` restricts the sweep to specific components
(default: every mounted component, matching `ProbeOptions.ids`); `settle` sets the
per-cell delay in milliseconds (default 60); `onProgress(done, total)` drives the
progress readout; `signal` cancels.

Restoration lives in `finally`, so a thrown detector or a mid-run cancel can never
strand the user in RTL at 150% font. This mirrors the save/restore contract in
`probeReactions`, extended to cover modifiers as well as overrides.

`store.hydrate` already clones modifiers wholesale and emits, and the modifier
controller picks the change up through its existing subscription, so applying a preset
needs no new plumbing.

Cancellation is an `AbortSignal` checked between cells, so Cancel takes effect within
one settle tick.

**Settle timing.** The default is 60 ms, matching `probeReactions`. Long text overrides
it to 150 ms: `createTextModifier.apply()` walks the body synchronously but then relies
on a `MutationObserver` for anything React renders afterwards, and 60 ms is not
reliably enough after a state change plus a full text rewrite.

## Two extractions from existing code

Both are additive. No existing call site changes behaviour.

**`clippedElements(limit)` out of `src/modifiers/layout.ts`.** The detection logic in
`overflowBoxes()` is what the sweep needs, but it returns anonymous rects and hardcodes
a cap of 30. Split it: `clippedElements(limit)` returns `HTMLElement[]` — a pure DOM
query with no formatting — and `overflowBoxes()` becomes `clippedElements(30).map(boxOf)`,
leaving the highlight painter untouched. The sweep calls `clippedElements(50)` and
filters to `el.closest('[data-stateflip-id="<id>"]')`, so a finding is attributed to the
component that owns it rather than to whichever cell happened to be running.

Layering holds: `layout.ts` exports a DOM primitive and the workflow layer composes it
with `selectorOf()` from `a11y.ts`. No modifier imports from `workflow/`.

**`runAxeRules(context, rules)` out of `src/workflow/a11y.ts`.** `loadAxe()` is
module-private and `runA11yCheck()` hardcodes its rule list and context. Extract a
shared primitive; `runA11yCheck` becomes one caller and the sweep's `contrastIn(id)`
becomes another, passing `include: [['[data-stateflip-id="<id>"]']]` and
`runOnly: ['color-contrast']`. Scoping axe to the component's subtree keeps each
dark-mode cell cheap and correctly attributed, which beats running it page-wide and
attributing afterwards, since forcing different components renders different DOM.

## Attribution and its limitation

A finding is attributed to a component by `closest('[data-stateflip-id="<id>"]')`.
`StateBoundary` adds that attribute; `useUIState` does not. A `useUIState`-only
component therefore lands in `unmeasured`, exactly as it already does for the coverage
report. This is consistent with existing behaviour and the docs already instruct people
to add the attribute, but it must be stated plainly in the new docs section so the
report is not read as "no problems" when it means "not measured".

## Overlay UI

A new "Edge-case matrix" section in `src/overlay/WorkflowControls.tsx`, below Reactions
and coverage.

- **Preset checkboxes** — all five on by default, in local state. Unchecking narrows the
  matrix and shortens the run proportionally.
- **Run / progress / Cancel** — `Busy` gains `'sweep'`; an `AbortController` in a ref
  backs Cancel.
- **The matrix**, grouped by component:

```
            RTL  150%  Mob  Long  Dark
UserList
  loading    ·    ·     ·    ·     ·
  empty      ·    ⚠2    ·    ·     ·
  error      ⚠1   ⚠3    ⚠1   ·     ⚠1
```

  Glyph columns run about 28 px, so five presets plus an indented row label fit the
  380 px panel without horizontal scrolling. `–` marks a state the component does not
  offer, matching the convention the coverage table already uses.
- **Clicking a cell applies that combination to the live page** via `store.hydrate`.
  This is the payoff: click `error × 150% font` and you are looking at the broken
  layout. A small copy icon on each cell yields `cellShareUrl()` instead, for sending
  to a teammate.
- **Copy report** emits `sweepMarkdown()`: the matrix table, then findings grouped by
  cell with selectors, plus a share link per failing cell.

## Site and documentation

All prose. **No new interactive demo**: the Features tabs promise "choose a test and
change the settings," and a sweep has nothing meaningful to adjust, so a mockup tab
would both break that contract and widen the site-versus-package divergence already
recorded against the site's parallel store.

- **`/docs` gains its own section**, `{ id: "matrix", label: "Edge-case matrix" }` in
  `SECTIONS`, after Testing workflows. It needs a heading rather than a sixth `<dt>` in
  the existing list because it has to carry the preset table, the `data-stateflip-id`
  requirement, and the click-to-apply behaviour.
- **Landing**: extend the `workflow-guide` copy in `features.tsx`, already the prose
  home for scenarios, accessibility, coverage and exports. One sentence plus the
  existing `/docs` link.
- **`README.md` and `FEATURES.md`**: a subsection under the workflow feature set, and
  `FEATURES.md`'s Roadmap updated — it currently lists only missing-image stress and a
  Remix plugin as planned.
- **`.changeset/`**: a minor-bump entry for 0.4.0.

## Testing

New `tests/sweep.test.tsx`:

- cells flag overflow under the layout presets
- the pre-run state is restored exactly after a normal run, after a cancel, and after a
  detector throws
- cancel marks `cancelled` and returns partial cells
- components without `data-stateflip-id` land in `unmeasured`
- presets do not compound across cells
- `sweepMarkdown` renders the table, the `–` convention, and the findings list

**jsdom does no layout.** `scrollWidth` and `clientWidth` are always 0 there, so
`clippedElements()` cannot detect anything in jsdom unaided — almost certainly why the
existing overflow painter has no test coverage. The tests stub geometry by defining
`scrollWidth`/`clientWidth` getters on fixture elements and setting `overflow` inline so
`getComputedStyle` reports it.

This tests the decision logic faithfully. It does **not** test real browser layout, and
the spec should not be read as claiming otherwise. Genuine layout verification is a
Playwright test against the playground, scoped separately.

## Risks

- **Run length on large pages.** The matrix is components × states × presets; a page
  with 20 registered components means roughly 400 cells and well over a minute. Cancel
  plus preset narrowing mitigate it. If this proves common, the next step is scoping a
  sweep to the currently selected component rather than the whole page.
- **Long text under repeated apply/cleanup.** Each cell toggles the text modifier on and
  off. `createTextModifier.cleanup()` restores originals exactly, but repeated cycling
  across dozens of cells is a new usage pattern and needs a dedicated test.
- **Findings are only as good as `data-stateflip-id` coverage.** See Attribution above.
