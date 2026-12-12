import { useSyncExternalStore } from 'react';
import type { StateFlipStore } from '../core/store';
import {
  CPU_LEVELS,
  DATA_STRESS_MODES,
  LOCALES,
  VIEWPORTS,
  ZOOMS,
  type CpuThrottle,
  type DataStress,
  type Modifiers,
  type NetworkAction,
  type NetworkRule,
  type ViewportPreset,
  type ZoomLevel,
  type AppLocale,
} from '../core/types';
import { getSkeletonTimings, subscribeSkeletonTimings } from '../modifiers/device';

const DATA_LABELS: Record<DataStress, string> = {
  off: 'Off',
  zero: '0 items',
  one: '1 item',
  thousand: '1,000 items',
  nulls: 'Null fields',
  emoji: 'Emoji',
  longWords: 'Long words',
};

const VIEW_LABELS: Record<ViewportPreset, string> = {
  full: 'Full',
  mobile: 'Mobile',
  tablet: 'Tablet',
  desktop: 'Desktop',
};

const ACTION_LABELS: Record<NetworkAction, string> = {
  delay: 'Delay',
  '500': '500',
  timeout: 'Timeout',
  empty: 'Empty',
  malformed: 'Bad JSON',
};

const LOCALE_LABELS: Record<AppLocale, string> = {
  off: 'App default',
  'en-US': 'English (US)',
  'de-DE': 'German',
  'ja-JP': 'Japanese',
  'ar-EG': 'Arabic',
};

function newRule(): NetworkRule {
  return {
    id: `r${Math.random().toString(36).slice(2, 8)}`,
    pattern: '/api/',
    action: 'delay',
    ms: 3000,
  };
}

export function StressControls({
  store,
  modifiers,
  uid,
}: {
  store: StateFlipStore;
  modifiers: Modifiers;
  uid: string;
}) {
  const timings = useSyncExternalStore(
    subscribeSkeletonTimings,
    getSkeletonTimings,
    getSkeletonTimings,
  );
  const setRules = (rules: NetworkRule[]) => store.setModifier('networkRules', rules);

  return (
    <>
      <div className="rules">
        {modifiers.networkRules.map((rule) => (
          <div className="rule" key={rule.id}>
            <input
              type="text"
              aria-label={`URL pattern ${rule.pattern || rule.id}`}
              value={rule.pattern}
              spellCheck={false}
              onChange={(event) =>
                setRules(
                  modifiers.networkRules.map((item) =>
                    item.id === rule.id ? { ...item, pattern: event.target.value } : item,
                  ),
                )
              }
            />
            <select
              aria-label={`Action for ${rule.pattern || 'rule'}`}
              value={rule.action}
              onChange={(event) =>
                setRules(
                  modifiers.networkRules.map((item) =>
                    item.id === rule.id
                      ? { ...item, action: event.target.value as NetworkAction }
                      : item,
                  ),
                )
              }
            >
              {(Object.keys(ACTION_LABELS) as NetworkAction[]).map((action) => (
                <option key={action} value={action}>
                  {ACTION_LABELS[action]}
                </option>
              ))}
            </select>
            {(rule.action === 'delay' || rule.action === 'timeout') && (
              <input
                type="number"
                min={0}
                aria-label={`Milliseconds for ${rule.pattern || 'rule'}`}
                value={rule.ms ?? ''}
                onChange={(event) =>
                  setRules(
                    modifiers.networkRules.map((item) =>
                      item.id === rule.id
                        ? { ...item, ms: Number(event.target.value) || 0 }
                        : item,
                    ),
                  )
                }
              />
            )}
            <button
              type="button"
              className="icon-btn"
              aria-label={`Remove rule ${rule.pattern || rule.id}`}
              onClick={() =>
                setRules(modifiers.networkRules.filter((item) => item.id !== rule.id))
              }
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
        ))}
        <button
          type="button"
          className="add"
          onClick={() => setRules([...modifiers.networkRules, newRule()])}
        >
          Add URL rule
        </button>
      </div>

      <section className="section" aria-labelledby={`${uid}-data`}>
        <h2 className="section-title" id={`${uid}-data`}>
          <span>Data stress</span>
        </h2>
        <label className="row">
          <span className="row-label">
            Shape
            <small>Rewrites data from useUIState</small>
          </span>
          <select
            className="select"
            aria-label="Data stress"
            value={modifiers.dataStress}
            onChange={(event) =>
              store.setModifier('dataStress', event.target.value as DataStress)
            }
          >
            {DATA_STRESS_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {DATA_LABELS[mode]}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="section" aria-labelledby={`${uid}-layout`}>
        <h2 className="section-title" id={`${uid}-layout`}>
          <span>Layout</span>
        </h2>
        <label className="row">
          <span className="row-label">Viewport</span>
          <select
            className="select"
            aria-label="Viewport"
            value={modifiers.viewport}
            onChange={(event) =>
              store.setModifier('viewport', event.target.value as ViewportPreset)
            }
          >
            {VIEWPORTS.map((viewport) => (
              <option key={viewport} value={viewport}>
                {VIEW_LABELS[viewport]}
              </option>
            ))}
          </select>
        </label>
        <label className="row">
          <span className="row-label">
            Zoom
            <small>Up to 200%</small>
          </span>
          <select
            className="select"
            aria-label="Zoom"
            value={modifiers.zoom}
            onChange={(event) =>
              store.setModifier('zoom', Number(event.target.value) as ZoomLevel)
            }
          >
            {ZOOMS.map((zoom) => (
              <option key={zoom} value={zoom}>
                {Math.round(zoom * 100)}%
              </option>
            ))}
          </select>
        </label>
        <label className="row">
          <span className="row-label">
            Highlight overflow
            <small>Outlines clipped text</small>
          </span>
          <input
            type="checkbox"
            role="switch"
            className="switch"
            checked={modifiers.highlightOverflow}
            onChange={(event) =>
              store.setModifier('highlightOverflow', event.target.checked)
            }
          />
        </label>
      </section>

      <section className="section" aria-labelledby={`${uid}-prefs`}>
        <h2 className="section-title" id={`${uid}-prefs`}>
          <span>Preferences</span>
        </h2>
        <Switch
          label="Dark mode"
          hint="Sets color-scheme and prefers-color-scheme"
          checked={modifiers.darkMode}
          onChange={(value) => store.setModifier('darkMode', value)}
        />
        <Switch
          label="High contrast"
          hint="prefers-contrast: more"
          checked={modifiers.highContrast}
          onChange={(value) => store.setModifier('highContrast', value)}
        />
        <Switch
          label="Reduced motion"
          hint="Stops animations and transitions"
          checked={modifiers.reducedMotion}
          onChange={(value) => store.setModifier('reducedMotion', value)}
        />
        <Switch
          label="Forced colors"
          hint="High-contrast canvas colors"
          checked={modifiers.forcedColors}
          onChange={(value) => store.setModifier('forcedColors', value)}
        />
      </section>

      <section className="section" aria-labelledby={`${uid}-locale`}>
        <h2 className="section-title" id={`${uid}-locale`}>
          <span>Locale</span>
        </h2>
        <label className="row">
          <span className="row-label">
            Default locale
            <small>Intl dates and numbers</small>
          </span>
          <select
            className="select"
            aria-label="Locale"
            value={modifiers.locale}
            onChange={(event) =>
              store.setModifier('locale', event.target.value as AppLocale)
            }
          >
            {LOCALES.map((locale) => (
              <option key={locale} value={locale}>
                {LOCALE_LABELS[locale]}
              </option>
            ))}
          </select>
        </label>
        <Switch
          label="German-length text"
          hint="About 30% longer than the real copy"
          checked={modifiers.germanText}
          onChange={(value) => store.setModifier('germanText', value)}
        />
      </section>

      <section className="section" aria-labelledby={`${uid}-device`}>
        <h2 className="section-title" id={`${uid}-device`}>
          <span>Slow device</span>
        </h2>
        <label className="row">
          <span className="row-label">
            CPU hint
            <small>Stalls the main thread. Not DevTools throttling.</small>
          </span>
          <select
            className="select"
            aria-label="CPU throttle"
            value={modifiers.cpuThrottle}
            onChange={(event) =>
              store.setModifier('cpuThrottle', Number(event.target.value) as CpuThrottle)
            }
          >
            {CPU_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level === 1 ? 'Off' : `${level}×`}
              </option>
            ))}
          </select>
        </label>
        <Switch
          label="Skeleton timing"
          hint="Measures how long loading UI stays up"
          checked={modifiers.skeletonTiming}
          onChange={(value) => store.setModifier('skeletonTiming', value)}
        />
        {modifiers.skeletonTiming && (
          <ul className="timings">
            {timings.length === 0 ? (
              <li>No skeleton timings yet.</li>
            ) : (
              timings.map((sample, index) => (
                <li key={`${sample.label}-${index}`}>
                  <span>{sample.label}</span>
                  <span
                    className={sample.ms < 100 || sample.ms > 3000 ? 'warn' : undefined}
                  >
                    {sample.ms} ms
                  </span>
                </li>
              ))
            )}
          </ul>
        )}
      </section>
    </>
  );
}

function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="row">
      <span className="row-label">
        {label}
        <small>{hint}</small>
      </span>
      <input
        type="checkbox"
        role="switch"
        className="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}
