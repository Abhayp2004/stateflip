import type { Modifier } from './types';

// A literal string, not an array join, so it stays tree-shakeable in the flat dist bundle.
const SKIP_SELECTOR =
  'script,style,noscript,template,textarea,input,select,' +
  '[contenteditable=""],[contenteditable="true"],stateflip-root,[data-stateflip-ignore]';

/**
 * Pseudo-localizes text so it is about 40% longer: vowels doubled, tildes appended.
 * Leading and trailing whitespace is kept so layout spacing does not change.
 */
/** German copy is often ~30% longer. Expands words without the tilde padding of long text. */
export function germanExpand(text: string): string {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  const [, lead = '', core = '', trail = ''] = match ?? [];
  if (!core) return text;
  const expanded = core.replace(/[A-Za-zÀ-ÿ]+/g, (word) =>
    word.length < 3 ? word + word : `${word}en`,
  );
  const target = Math.ceil(core.length * 1.3);
  if (expanded.length >= target) return `${lead}${expanded}${trail}`;
  const pad = 'ung'
    .repeat(Math.ceil((target - expanded.length) / 3))
    .slice(0, target - expanded.length);
  return `${lead}${expanded}${pad}${trail}`;
}

export function pseudoLocalize(text: string): string {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  const [, lead = '', core = '', trail = ''] = match ?? [];
  if (!core) return text;
  const stretched = core.replace(/[aeiouAEIOU]/g, (v) => v + v.toLowerCase());
  const target = Math.ceil(core.length * 1.4);
  const tildes = '~'.repeat(Math.max(2, target - stretched.length));
  return `${lead}${stretched}${tildes}${trail}`;
}

interface Tracked {
  original: string;
  padded: string;
}

/** Pads every visible text node with `transform`, and restores originals exactly. */
export function createTextModifier(): Modifier<(text: string) => string> {
  const tracked = new Map<Text, Tracked>();
  let observer: MutationObserver | null = null;
  let transform = (text: string) => text;

  const shouldSkip = (node: Text) => {
    const parent = node.parentElement;
    return !parent || !node.data.trim() || parent.closest(SKIP_SELECTOR) !== null;
  };

  const pad = (node: Text) => {
    const known = tracked.get(node);
    if (known && node.data === known.padded) return;
    if (shouldSkip(node)) return;
    const original = node.data;
    const padded = transform(original);
    tracked.set(node, { original, padded });
    node.data = padded;
  };

  const walk = (root: Node) => {
    if (root.nodeType === Node.TEXT_NODE) return pad(root as Text);
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    if ((root as Element).closest(SKIP_SELECTOR)) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    nodes.forEach(pad);
  };

  const prune = () => {
    for (const node of tracked.keys()) if (!node.isConnected) tracked.delete(node);
  };

  return {
    apply(next) {
      transform = next;
      if (observer) return;
      observer = new MutationObserver((records) => {
        let removed = false;
        for (const record of records) {
          if (record.type === 'characterData') pad(record.target as Text);
          else {
            record.addedNodes.forEach(walk);
            if (record.removedNodes.length) removed = true;
          }
        }
        if (removed) prune();
      });
      walk(document.body);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    },
    cleanup() {
      if (!observer) return;
      // Handle changes the app made since the last callback before restoring.
      observer.takeRecords();
      observer.disconnect();
      observer = null;
      for (const [node, { original, padded }] of tracked) {
        if (node.data === padded) node.data = original;
      }
      tracked.clear();
    },
  };
}

/** Pads every visible text node, keeps padding new and changed text, and restores originals exactly. */
export function createLongTextModifier(): Modifier<void> {
  const text = createTextModifier();
  return {
    apply() {
      text.apply(pseudoLocalize);
    },
    cleanup() {
      text.cleanup();
    },
  };
}
