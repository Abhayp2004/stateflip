import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { getStorage, PANEL_STORAGE_KEY, shareTarget } from '../core/persistence';
import { countActive, type StateFlipStore } from '../core/store';
import {
  FORCED_STATES,
  type ComponentEntry,
  type FontScale,
  type ForcedState,
  type NetworkMode,
} from '../core/types';
import { findBoxes, type Box } from './highlight';
import { isEditableTarget, matchesShortcut, parseShortcut } from './shortcut';
import { ReactionOutlines } from './ReactionOutlines';
import { StressControls } from './StressControls';
import { WorkflowControls } from './WorkflowControls';
import { overlayCss } from './styles';

export const HOST_TAG = 'stateflip-root';

export interface OverlayProps {
  store: StateFlipStore;
  shortcut: string;
  defaultOpen?: boolean;
}

/** Mounts the overlay in a Shadow DOM root so app CSS and overlay CSS never mix. */
export function Overlay(props: OverlayProps) {
  const [root, setRoot] = useState<ShadowRoot | null>(null);

  useEffect(() => {
    const host = document.createElement(HOST_TAG);
    host.setAttribute('data-stateflip-ignore', '');
    const shadow = host.attachShadow({ mode: 'open' });
    document.body.appendChild(host);
    setRoot(shadow);
    return () => host.remove();
  }, []);

  return root ? createPortal(<Panel {...props} root={root} />, root) : null;
}

interface Position {
  x: number;
  y: number;
}

const MARGIN = 8;

function loadPosition(): Position | null {
  try {
    const raw = getStorage()?.getItem(PANEL_STORAGE_KEY);
    const pos = raw ? (JSON.parse(raw) as Position) : null;
    return pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) ? pos : null;
  } catch {
    return null;
  }
}

function savePosition(pos: Position | null) {
  try {
    const storage = getStorage();
    if (pos) storage?.setItem(PANEL_STORAGE_KEY, JSON.stringify(pos));
    else storage?.removeItem(PANEL_STORAGE_KEY);
  } catch {
    // Best effort.
  }
}

function clamp(pos: Position, width: number, height: number): Position {
  const maxX = Math.max(MARGIN, window.innerWidth - width - MARGIN);
  const maxY = Math.max(MARGIN, window.innerHeight - height - MARGIN);
  return {
    x: Math.round(Math.min(Math.max(pos.x, MARGIN), maxX)),
    y: Math.round(Math.min(Math.max(pos.y, MARGIN), maxY)),
  };
}

const STATE_LABELS: Record<ForcedState, string> = {
  loading: 'Loading',
  empty: 'Empty',
  error: 'Error',
  partial: 'Partial',
};

const FONT_OPTIONS: { value: FontScale; label: string }[] = [
  { value: 1, label: '100%' },
  { value: 1.25, label: '125%' },
  { value: 1.5, label: '150%' },
];

const NETWORK_OPTIONS: { value: NetworkMode; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'slow', label: 'Slow' },
  { value: 'fail', label: 'Fail' },
];

function Panel({
  store,
  shortcut,
  defaultOpen = false,
  root,
}: OverlayProps & { root: ShadowRoot }) {
  const snap = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );
  const [open, setOpen] = useState(defaultOpen);
  const [query, setQuery] = useState('');
  const [pos, setPos] = useState<Position | null>(loadPosition);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [status, setStatus] = useState('');
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const restoreFocus = useRef<HTMLElement | null>(null);
  const openRef = useRef(open);
  openRef.current = open;

  const active = countActive(snap);
  const uid = useId();

  const toggle = useCallback(
    (next?: boolean) => {
      setOpen((current) => {
        const value = next ?? !current;
        if (value && !current) {
          const focused = document.activeElement;
          restoreFocus.current =
            focused instanceof HTMLElement && focused !== root.host ? focused : null;
        }
        return value;
      });
    },
    [root],
  );

  useEffect(() => {
    const parsed = parseShortcut(shortcut);
    const onKeyDown = (event: KeyboardEvent) => {
      const path = event.composedPath();
      const target = path[0] ?? event.target;
      const fromOverlay = path.includes(root.host);
      if (
        event.key === 'Escape' &&
        openRef.current &&
        (fromOverlay || !isEditableTarget(target))
      ) {
        event.preventDefault();
        toggle(false);
        return;
      }
      const canCloseFromInput =
        fromOverlay && openRef.current && (parsed.ctrl || parsed.alt || parsed.meta);
      if (!canCloseFromInput && isEditableTarget(target)) return;
      if (matchesShortcut(event, parsed)) {
        event.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [shortcut, root, toggle]);

  const wasOpen = useRef(open);
  useEffect(() => {
    if (open && !wasOpen.current) searchRef.current?.focus();
    if (!open && wasOpen.current) {
      const target = restoreFocus.current;
      if (target?.isConnected) target.focus();
      restoreFocus.current = null;
      setBoxes([]);
    }
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    savePosition(pos);
  }, [pos]);

  useEffect(() => {
    if (!open) return;
    const onResize = () => {
      const panel = panelRef.current;
      if (!panel) return;
      setPos((current) =>
        current ? clamp(current, panel.offsetWidth, panel.offsetHeight) : current,
      );
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open]);

  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(''), 2500);
    return () => clearTimeout(timer);
  }, [status]);

  const onDragStart = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const panel = panelRef.current;
    if (event.button !== 0 || !panel) return;
    event.preventDefault();
    const rect = panel.getBoundingClientRect();
    const dx = event.clientX - rect.left;
    const dy = event.clientY - rect.top;
    const onMove = (e: PointerEvent) =>
      setPos(clamp({ x: e.clientX - dx, y: e.clientY - dy }, rect.width, rect.height));
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const onHandleKey = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const panel = panelRef.current;
    if (!panel) return;
    if (event.key === 'Home') {
      event.preventDefault();
      setPos(null);
      return;
    }
    const step = event.shiftKey ? 50 : 10;
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = delta[event.key];
    if (!move) return;
    event.preventDefault();
    const rect = panel.getBoundingClientRect();
    setPos(
      clamp({ x: rect.left + move[0], y: rect.top + move[1] }, rect.width, rect.height),
    );
  };

  const copyShareLink = async () => {
    const target = shareTarget(window.location.href, store.getPersistedState());
    let copied: boolean;
    try {
      await navigator.clipboard.writeText(target.value);
      copied = true;
    } catch {
      const area = document.createElement('textarea');
      area.value = target.value;
      root.appendChild(area);
      area.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      area.remove();
    }
    setFallbackUrl(copied ? null : target.value);
    setStatus(
      copied
        ? target.relative
          ? 'Path copied — paste after your own dev URL'
          : 'Link copied'
        : 'Copy the link below',
    );
  };

  const mountedIds = useMemo(
    () => new Set(snap.components.map((c) => c.id)),
    [snap.components],
  );
  const offscreen = Object.keys(snap.overrides).filter((id) => !mountedIds.has(id));
  const q = query.trim().toLowerCase();
  const visible = q
    ? snap.components.filter(
        (c) => c.label.toLowerCase().includes(q) || c.id.toLowerCase().includes(q),
      )
    : snap.components;

  const m = snap.modifiers;
  const panelStyle = pos ? { left: pos.x, top: pos.y } : { right: 16, bottom: 16 };

  return (
    <div className="sf">
      <style>{overlayCss}</style>
      {open ? (
        <section
          ref={panelRef}
          className="panel"
          role="dialog"
          aria-label="StateFlip"
          style={panelStyle}
        >
          <header className="header">
            <button
              type="button"
              className="handle"
              aria-label="Move panel. Drag, or use arrow keys. Home docks it back."
              onPointerDown={onDragStart}
              onKeyDown={onHandleKey}
              onDoubleClick={() => setPos(null)}
            >
              <GripIcon />
            </button>
            <span className="brand">
              <span className="mark" aria-hidden="true">
                <MarkIcon />
              </span>
              <span className="title" translate="no">
                StateFlip
              </span>
            </span>
            <span
              className="count"
              data-active={active > 0}
              aria-label={`${active} active ${active === 1 ? 'override' : 'overrides'}`}
            >
              {active}
            </span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Close StateFlip"
              title="Close (Esc)"
              onClick={() => toggle(false)}
            >
              <CloseIcon />
            </button>
          </header>

          <div className="body">
            <div className="search-wrap">
              <label className="sr-only" htmlFor={`${uid}-search`}>
                Search components
              </label>
              <SearchIcon />
              <input
                ref={searchRef}
                id={`${uid}-search`}
                className="search"
                type="search"
                placeholder="Find a component…"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <section className="section" aria-labelledby={`${uid}-components`}>
              <h2 className="section-title" id={`${uid}-components`}>
                <span>Components</span>
                <span>{snap.components.length}</span>
              </h2>
              {visible.length > 0 ? (
                <ul className="list">
                  {visible.map((entry) => (
                    <ComponentRow
                      key={entry.id}
                      entry={entry}
                      value={snap.overrides[entry.id] ?? null}
                      onChange={(state) => store.setOverride(entry.id, state)}
                      onHighlight={(on) => setBoxes(on ? findBoxes(entry.id) : [])}
                    />
                  ))}
                </ul>
              ) : (
                <p className="empty">
                  {snap.components.length === 0
                    ? 'No components using useUIState or StateBoundary are on screen.'
                    : `No components match "${query}".`}
                </p>
              )}
              {offscreen.length > 0 && (
                <p className="hint">
                  {offscreen.length} forced{' '}
                  {offscreen.length === 1 ? 'component is' : 'components are'} not on
                  screen.{' '}
                  <button
                    type="button"
                    onClick={() => offscreen.forEach((id) => store.setOverride(id, null))}
                  >
                    Clear
                  </button>
                </p>
              )}
            </section>

            <section className="section" aria-labelledby={`${uid}-global`}>
              <h2 className="section-title" id={`${uid}-global`}>
                <span>Global</span>
              </h2>
              <label className="row">
                <span className="row-label">
                  Right-to-left
                  <small>Sets dir="rtl" on &lt;html&gt;</small>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  className="switch"
                  checked={m.rtl}
                  onChange={(e) => store.setModifier('rtl', e.target.checked)}
                />
              </label>
              <label className="row">
                <span className="row-label">
                  Long text
                  <small>Pads every label about 40%</small>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  className="switch"
                  checked={m.longText}
                  onChange={(e) => store.setModifier('longText', e.target.checked)}
                />
              </label>
              <div className="row row-stack">
                <span className="row-label" id={`${uid}-font`}>
                  Font scale
                </span>
                <Segmented
                  name={`${uid}-font-scale`}
                  labelledBy={`${uid}-font`}
                  value={m.fontScale}
                  options={FONT_OPTIONS}
                  onChange={(v) => store.setModifier('fontScale', v)}
                />
              </div>
              <div className="row row-stack">
                <span className="row-label" id={`${uid}-network`}>
                  Network
                  <small>fetch and XHR. URL rules below win.</small>
                </span>
                <Segmented
                  name={`${uid}-network-mode`}
                  labelledBy={`${uid}-network`}
                  value={m.network}
                  options={NETWORK_OPTIONS}
                  onChange={(v) => store.setModifier('network', v)}
                />
              </div>
              <StressControls store={store} modifiers={m} uid={uid} />
            </section>
            <WorkflowControls
              store={store}
              uid={uid}
              onHighlight={(box) => setBoxes(box ? [box] : [])}
            />
          </div>

          <footer className="footer">
            <button
              type="button"
              className="btn"
              disabled={active === 0}
              onClick={() => store.resetAll()}
            >
              Reset all
            </button>
            <button type="button" className="btn btn-primary" onClick={copyShareLink}>
              <CopyIcon />
              Copy share link
            </button>
            <span className="status" role="status" aria-live="polite">
              {status}
            </span>
            <ShortcutHint shortcut={shortcut} />
          </footer>
          {fallbackUrl && (
            <div className="share-fallback">
              <label className="sr-only" htmlFor={`${uid}-share`}>
                Share link
              </label>
              <input
                id={`${uid}-share`}
                className="search"
                readOnly
                value={fallbackUrl}
                autoFocus
                onFocus={(e) => e.target.select()}
              />
              <button
                type="button"
                className="icon-btn"
                aria-label="Dismiss share link"
                onClick={() => setFallbackUrl(null)}
              >
                <CloseIcon />
              </button>
            </div>
          )}
        </section>
      ) : (
        active > 0 && (
          <button
            type="button"
            className="badge"
            aria-label={`StateFlip: ${active} active ${active === 1 ? 'override' : 'overrides'}. Open panel.`}
            title={`StateFlip (${shortcut})`}
            onClick={() => toggle(true)}
          >
            <span className="mark" aria-hidden="true">
              <MarkIcon />
            </span>
            <span translate="no">StateFlip</span>
            <span className="badge-sep" aria-hidden="true" />
            <span className="badge-dot">{active}</span>
          </button>
        )
      )}
      <ReactionOutlines />
      {boxes.map((box, i) => (
        <div
          key={i}
          className="highlight"
          aria-hidden="true"
          style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
        />
      ))}
    </div>
  );
}

function ComponentRow({
  entry,
  value,
  onChange,
  onHighlight,
}: {
  entry: ComponentEntry;
  value: ForcedState | null;
  onChange: (state: ForcedState | null) => void;
  onHighlight: (on: boolean) => void;
}) {
  const uid = useId();
  const options = useMemo(
    () => [
      { value: 'real' as const, label: 'Real' },
      ...FORCED_STATES.filter((s) => entry.states.includes(s)).map((s) => ({
        value: s,
        label: STATE_LABELS[s],
      })),
    ],
    [entry.states],
  );

  return (
    <li
      className="comp"
      data-forced={value !== null}
      onMouseEnter={() => onHighlight(true)}
      onMouseLeave={() => onHighlight(false)}
      onFocus={() => onHighlight(true)}
      onBlur={() => onHighlight(false)}
    >
      <div className="comp-head">
        <span className="comp-label" id={`${uid}-label`}>
          {entry.label}
        </span>
        {entry.label !== entry.id && <span className="comp-id">{entry.id}</span>}
        {entry.mounted > 1 && (
          <span className="pill" title="Mounted instances">
            ×{entry.mounted}
          </span>
        )}
      </div>
      <Segmented
        name={`${uid}-state`}
        labelledBy={`${uid}-label`}
        ariaLabel={`State for ${entry.label}`}
        value={value ?? 'real'}
        options={options}
        onChange={(v) => onChange(v === 'real' ? null : v)}
      />
    </li>
  );
}

function Segmented<T extends string | number>({
  name,
  labelledBy,
  ariaLabel,
  value,
  options,
  onChange,
}: {
  name: string;
  labelledBy?: string;
  ariaLabel?: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      className="seg"
      role="radiogroup"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : labelledBy}
      style={{ '--segments': options.length } as CSSProperties}
    >
      {options.map((option) => (
        <label key={String(option.value)} className="seg-opt">
          <input
            type="radio"
            name={name}
            value={String(option.value)}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
}

function ShortcutHint({ shortcut }: { shortcut: string }) {
  const parsed = parseShortcut(shortcut);
  const parts: string[] = [];
  if (parsed.ctrl) parts.push('Ctrl');
  if (parsed.meta) parts.push('⌘');
  if (parsed.alt) parts.push('Alt');
  if (parsed.shift) parts.push('Shift');
  if (parsed.key) {
    parts.push(parsed.key.length === 1 ? parsed.key.toUpperCase() : parsed.key);
  }
  if (parts.length === 0) return null;
  return (
    <span className="shortcut" aria-hidden="true">
      {parts.map((part) => (
        <kbd key={part} className="kbd">
          {part}
        </kbd>
      ))}
    </span>
  );
}

function MarkIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor">
      <path d="M2 4h28l-7 10H2zM30 28H2l7-10h21z" />
    </svg>
  );
}

function GripIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="5" cy="9" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="9" r="1" fill="currentColor" stroke="none" />
      <circle cx="19" cy="9" r="1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="15" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="15" r="1" fill="currentColor" stroke="none" />
      <circle cx="19" cy="15" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      className="search-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="14" height="14" x="8" y="8" rx="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}
