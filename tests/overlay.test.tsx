import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { StateBoundary, StateFlipProvider, useUIState } from '../src';
import { HOST_TAG } from '../src/overlay/Overlay';
import {
  isEditableTarget,
  matchesShortcut,
  parseShortcut,
} from '../src/overlay/shortcut';

function UserList() {
  const { loading, error, data } = useUIState(
    'UserList',
    { loading: false, error: null as Error | null, data: ['Ada', 'Linus'] },
    { label: 'User list' },
  );
  if (loading) return <p>Loading users…</p>;
  if (error) return <p>Could not load users</p>;
  if (data.length === 0) return <p>No users yet</p>;
  return <p>{data.join(', ')}</p>;
}

function App({ shortcut }: { shortcut?: string }) {
  const [showCart, setShowCart] = useState(true);
  return (
    <StateFlipProvider persist={false} shortcut={shortcut}>
      <input aria-label="App input" />
      <button onClick={() => setShowCart(false)}>Hide cart</button>
      <UserList />
      {showCart && (
        <StateBoundary id="Cart" empty={<p>Cart is empty</p>}>
          <p>2 items</p>
        </StateBoundary>
      )}
    </StateFlipProvider>
  );
}

function shadow() {
  const host = document.querySelector(HOST_TAG);
  expect(host?.shadowRoot).toBeTruthy();
  return within(host!.shadowRoot as unknown as HTMLElement);
}

function pressShortcut(target: Element = document.body) {
  fireEvent.keyDown(target, { key: 'U', code: 'KeyU', ctrlKey: true, shiftKey: true });
}

describe('overlay', () => {
  it('mounts in a shadow root on a <stateflip-root> host', () => {
    render(<App />);
    const host = document.querySelector(HOST_TAG)!;
    expect(host.shadowRoot!.querySelector('style')!.textContent).toContain('.panel');
    expect(shadow().queryByRole('dialog')).toBeNull();
  });

  it('opens on the shortcut, closes on Escape, and lists mounted components', () => {
    render(<App />);
    pressShortcut();
    const dialog = shadow().getByRole('dialog', { name: 'StateFlip' });
    expect(within(dialog).getByText('User list')).toBeTruthy();
    expect(within(dialog).getByText('Cart')).toBeTruthy();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(shadow().queryByRole('dialog')).toBeNull();
  });

  it('ignores the shortcut while typing in an input', () => {
    render(<App />);
    pressShortcut(screen.getByLabelText('App input'));
    expect(shadow().queryByRole('dialog')).toBeNull();
  });

  it('closes with the shortcut while the panel search is focused', () => {
    render(<App />);
    const button = screen.getByRole('button', { name: 'Hide cart' });
    button.focus();
    pressShortcut(button);

    const search = shadow().getByLabelText('Search components');
    expect(search.getRootNode()).toHaveProperty('activeElement', search);
    pressShortcut(search);

    expect(shadow().queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('supports a custom shortcut', () => {
    render(<App shortcut="alt+s" />);
    pressShortcut();
    expect(shadow().queryByRole('dialog')).toBeNull();
    fireEvent.keyDown(document.body, { key: 'ß', code: 'KeyS', altKey: true });
    expect(shadow().getByRole('dialog')).toBeTruthy();
  });

  it('changing a picker updates the component, and Reset all restores it', () => {
    render(<App />);
    pressShortcut();
    const ui = shadow();
    const group = ui.getByRole('radiogroup', { name: 'State for User list' });
    fireEvent.click(within(group).getByLabelText('Loading'));
    expect(screen.getByText('Loading users…')).toBeTruthy();
    fireEvent.click(within(group).getByLabelText('Empty'));
    expect(screen.getByText('No users yet')).toBeTruthy();
    fireEvent.click(within(group).getByLabelText('Error'));
    expect(screen.getByText('Could not load users')).toBeTruthy();
    expect(ui.getByLabelText('1 active override')).toBeTruthy();

    fireEvent.click(ui.getByRole('button', { name: 'Reset all' }));
    expect(screen.getByText('Ada, Linus')).toBeTruthy();
  });

  it('only offers states a StateBoundary has fallbacks for', () => {
    render(<App />);
    pressShortcut();
    const group = shadow().getByRole('radiogroup', { name: 'State for Cart' });
    const labels = within(group)
      .getAllByRole('radio')
      .map((r) => r.parentElement!.textContent);
    expect(labels).toEqual(['Real', 'Empty']);
    fireEvent.click(within(group).getByLabelText('Empty'));
    expect(screen.getByText('Cart is empty')).toBeTruthy();
  });

  it('drops unmounted components from the list', () => {
    render(<App />);
    pressShortcut();
    expect(shadow().queryByText('Cart')).toBeTruthy();
    act(() => fireEvent.click(screen.getByText('Hide cart')));
    expect(shadow().queryByText('Cart')).toBeNull();
  });

  it('filters components with search', () => {
    render(<App />);
    pressShortcut();
    const ui = shadow();
    fireEvent.change(ui.getByLabelText('Search components'), {
      target: { value: 'cart' },
    });
    expect(ui.queryByText('User list')).toBeNull();
    expect(ui.getByText('Cart')).toBeTruthy();
  });

  it('shows a badge with the active count while closed', () => {
    render(<App />);
    pressShortcut();
    fireEvent.click(shadow().getByRole('switch', { name: /Right-to-left/ }));
    fireEvent.click(shadow().getByRole('button', { name: 'Close StateFlip' }));
    const badge = shadow().getByRole('button', { name: /1 active override/ });
    fireEvent.click(badge);
    expect(shadow().getByRole('dialog')).toBeTruthy();
  });

  it('copies a share link, or shows it when the clipboard is blocked', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    render(<App />);
    pressShortcut();
    const ui = shadow();
    fireEvent.click(ui.getByRole('switch', { name: /Right-to-left/ }));
    await act(async () =>
      fireEvent.click(ui.getByRole('button', { name: 'Copy share link' })),
    );
    // jsdom's default href is http://localhost:3000/, a local origin, so the
    // copied value is a portable path rather than an absolute URL.
    expect(writeText.mock.calls[0]![0]).toContain('uistate=');
    expect(writeText.mock.calls[0]![0]).not.toMatch(/^https?:/);
    expect(ui.getByRole('status').textContent).toBe(
      'Path copied — paste after your own dev URL',
    );

    writeText.mockRejectedValue(new Error('blocked'));
    await act(async () =>
      fireEvent.click(ui.getByRole('button', { name: 'Copy share link' })),
    );
    expect((ui.getByLabelText('Share link') as HTMLInputElement).value).toContain(
      'uistate=',
    );
  });

  it('removes the host on unmount', () => {
    const { unmount } = render(<App />);
    unmount();
    expect(document.querySelector(HOST_TAG)).toBeNull();
  });
});

describe('shortcut helpers', () => {
  it('parses and matches', () => {
    const sc = parseShortcut('Ctrl+Shift+U');
    expect(sc).toEqual({ key: 'u', ctrl: true, shift: true, alt: false, meta: false });
    const ev = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init);
    expect(matchesShortcut(ev({ key: 'U', ctrlKey: true, shiftKey: true }), sc)).toBe(
      true,
    );
    expect(matchesShortcut(ev({ key: 'u', ctrlKey: true }), sc)).toBe(false);
    expect(
      matchesShortcut(ev({ key: 'u', ctrlKey: true, shiftKey: true, metaKey: true }), sc),
    ).toBe(false);
  });

  it('detects editable targets', () => {
    const text = document.createElement('input');
    const box = document.createElement('input');
    box.type = 'checkbox';
    const area = document.createElement('textarea');
    expect(isEditableTarget(text)).toBe(true);
    expect(isEditableTarget(area)).toBe(true);
    expect(isEditableTarget(box)).toBe(false);
    expect(isEditableTarget(document.body)).toBe(false);
  });
});
