export interface Shortcut {
  key: string;
  ctrl: boolean;
  shift: boolean;
  alt: boolean;
  meta: boolean;
}

export function parseShortcut(value: string): Shortcut {
  const shortcut: Shortcut = {
    key: '',
    ctrl: false,
    shift: false,
    alt: false,
    meta: false,
  };
  for (const raw of value.toLowerCase().split('+')) {
    const part = raw.trim();
    if (part === 'ctrl' || part === 'control') shortcut.ctrl = true;
    else if (part === 'shift') shortcut.shift = true;
    else if (part === 'alt' || part === 'option') shortcut.alt = true;
    else if (part === 'meta' || part === 'cmd' || part === 'command' || part === 'super')
      shortcut.meta = true;
    else if (part) shortcut.key = part;
  }
  return shortcut;
}

export function matchesShortcut(event: KeyboardEvent, shortcut: Shortcut): boolean {
  if (!shortcut.key) return false;
  if (
    event.ctrlKey !== shortcut.ctrl ||
    event.shiftKey !== shortcut.shift ||
    event.altKey !== shortcut.alt ||
    event.metaKey !== shortcut.meta
  ) {
    return false;
  }
  if (event.key?.toLowerCase() === shortcut.key) return true;
  // Alt and Shift change `event.key` on some layouts, so fall back to the physical key.
  if (/^[a-z]$/.test(shortcut.key))
    return event.code === `Key${shortcut.key.toUpperCase()}`;
  if (/^[0-9]$/.test(shortcut.key)) return event.code === `Digit${shortcut.key}`;
  return false;
}

const NON_TEXT_INPUTS = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'range',
  'color',
  'file',
  'image',
]);

/** True when the user is typing, so shortcuts must not fire. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as Element).closest !== 'function') return false;
  const el = target as HTMLElement;
  if (el.isContentEditable) return true;
  if (el.tagName === 'INPUT') return !NON_TEXT_INPUTS.has((el as HTMLInputElement).type);
  return el.tagName === 'TEXTAREA' || el.tagName === 'SELECT';
}
