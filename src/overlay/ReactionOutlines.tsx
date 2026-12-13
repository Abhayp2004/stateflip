import { useEffect, useState, useSyncExternalStore } from 'react';
import type { ReactionView } from '../workflow/reports';
import { getReports, subscribeReports } from '../workflow/reports';
import { findBoxes, type Box } from './highlight';

interface Outline extends Box {
  key: string;
  kind: 'reacts' | 'ignores';
  label: string;
}

function outlinesFor(view: ReactionView): Outline[] {
  const out: Outline[] = [];
  for (const [id, row] of Object.entries(view.map)) {
    const kind = row[view.state];
    if (kind !== 'reacts' && kind !== 'ignores') continue;
    findBoxes(id).forEach((box, i) => {
      out.push({
        ...box,
        key: `${id}-${i}`,
        kind,
        label: `${id} · ${kind === 'reacts' ? 'reacts to' : 'ignores'} ${view.state}`,
      });
    });
  }
  return out;
}

/** Draws green (reacts) and red dashed (ignores) outlines over measured components. */
export function ReactionOutlines() {
  const view = useSyncExternalStore(
    subscribeReports,
    () => getReports().reactions,
    () => null,
  );
  const [outlines, setOutlines] = useState<Outline[]>([]);

  useEffect(() => {
    if (!view) {
      setOutlines([]);
      return;
    }
    const update = () => setOutlines(outlinesFor(view));
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [view]);

  return (
    <>
      {outlines.map((box) => (
        <div
          key={box.key}
          className="react-box"
          data-kind={box.kind}
          aria-hidden="true"
          style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
        >
          <span className="react-tag">{box.label}</span>
        </div>
      ))}
    </>
  );
}
