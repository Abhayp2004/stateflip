import type { AppLocale } from '../core/types';
import type { Modifier } from './types';

const LOCALE_EVENT = 'stateflip-locale';

type ToLocale = (
  this: unknown,
  locales?: Intl.LocalesArgument,
  options?: object,
) => string;

function localeMethods(): [object, string][] {
  return [
    [Date.prototype, 'toLocaleString'],
    [Date.prototype, 'toLocaleDateString'],
    [Date.prototype, 'toLocaleTimeString'],
    [Number.prototype, 'toLocaleString'],
  ];
}

function isDefaultLocale(locales: Intl.LocalesArgument | undefined): boolean {
  return (
    locales == null || locales === '' || (Array.isArray(locales) && locales.length === 0)
  );
}

/**
 * Forces the default locale for `Intl` formatters, `Date`/`Number` `toLocale*`,
 * `navigator.language(s)` and `<html lang>`.
 * Explicit locales passed by the app are left alone.
 * Dispatches `stateflip-locale` so the page can re-render.
 */
export function createLocaleModifier(): Modifier<AppLocale> {
  let originalDate: typeof Intl.DateTimeFormat | null = null;
  let originalNumber: typeof Intl.NumberFormat | null = null;
  let originalMethods: ToLocale[] = [];
  let locale: AppLocale = 'off';
  let previousLang: string | null = null;
  let installed = false;

  const notify = () => window.dispatchEvent(new Event(LOCALE_EVENT));
  const pick = (locales: Intl.LocalesArgument | undefined) =>
    isDefaultLocale(locales) && locale !== 'off' ? locale : locales;

  const install = () => {
    installed = true;
    previousLang = document.documentElement.getAttribute('lang');

    originalDate = Intl.DateTimeFormat;
    originalNumber = Intl.NumberFormat;
    const RealDate = originalDate;
    const RealNumber = originalNumber;
    const DateFormat = function StateFlipDateTimeFormat(
      locales?: Intl.LocalesArgument,
      options?: Intl.DateTimeFormatOptions,
    ) {
      return new RealDate(pick(locales), options);
    } as unknown as typeof Intl.DateTimeFormat;
    Object.assign(DateFormat, {
      prototype: RealDate.prototype,
      supportedLocalesOf: RealDate.supportedLocalesOf.bind(RealDate),
    });
    Intl.DateTimeFormat = DateFormat;

    const NumberFormat = function StateFlipNumberFormat(
      locales?: Intl.LocalesArgument,
      options?: Intl.NumberFormatOptions,
    ) {
      return new RealNumber(pick(locales), options);
    } as unknown as typeof Intl.NumberFormat;
    Object.assign(NumberFormat, {
      prototype: RealNumber.prototype,
      supportedLocalesOf: RealNumber.supportedLocalesOf.bind(RealNumber),
    });
    Intl.NumberFormat = NumberFormat;

    originalMethods = localeMethods().map(([proto, name]) => {
      const real = (proto as Record<string, ToLocale>)[name]!;
      (proto as Record<string, ToLocale>)[name] = function (
        this: unknown,
        locales?: Intl.LocalesArgument,
        options?: object,
      ) {
        return real.call(this, pick(locales), options);
      };
      return real;
    });

    try {
      Object.defineProperty(navigator, 'language', {
        configurable: true,
        get: () => (locale === 'off' ? Navigator.prototype.language : locale),
      });
      Object.defineProperty(navigator, 'languages', {
        configurable: true,
        get: () => (locale === 'off' ? Navigator.prototype.languages : [locale]),
      });
    } catch {
      // Some environments lock navigator; Intl patching still works.
    }
  };

  return {
    apply(next) {
      if (next === 'off') {
        this.cleanup();
        return;
      }
      locale = next;
      if (!installed) install();
      document.documentElement.lang = next;
      notify();
    },
    cleanup() {
      if (!installed) return;
      if (originalDate) Intl.DateTimeFormat = originalDate;
      if (originalNumber) Intl.NumberFormat = originalNumber;
      localeMethods().forEach(([proto, name], i) => {
        (proto as Record<string, ToLocale>)[name] = originalMethods[i]!;
      });
      originalDate = null;
      originalNumber = null;
      originalMethods = [];
      try {
        delete (navigator as unknown as Record<string, unknown>).language;
        delete (navigator as unknown as Record<string, unknown>).languages;
      } catch {
        // Ignore locked navigator objects.
      }
      if (previousLang === null) document.documentElement.removeAttribute('lang');
      else document.documentElement.setAttribute('lang', previousLang);
      installed = false;
      locale = 'off';
      notify();
    },
  };
}

export const LOCALE_CHANGE_EVENT = LOCALE_EVENT;
