// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StateBoundary, StateFlipProvider, useUIState } from '../src';

function List() {
  const { data } = useUIState('List', { loading: false, error: null, data: ['a', 'b'] });
  return (
    <ul>
      {data.map((d) => (
        <li key={d}>{d}</li>
      ))}
    </ul>
  );
}

describe('SSR', () => {
  it('renders on the server without window or document', () => {
    expect(typeof window).toBe('undefined');
    const html = renderToString(
      <StateFlipProvider>
        <List />
        <StateBoundary id="Cart" empty={<p>Empty</p>}>
          <p>Items</p>
        </StateBoundary>
      </StateFlipProvider>,
    );
    expect(html).toContain('<li>a</li>');
    expect(html).toContain('Items');
    expect(html).not.toContain('stateflip-root');
  });
});
