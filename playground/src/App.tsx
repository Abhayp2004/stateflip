import { useEffect, useState } from 'react';
import { StateBoundary } from 'stateflip';
import { Cart, CartError, CartSkeleton, EmptyCart } from './components/Cart';
import { ProfileCard } from './components/ProfileCard';
import { StatsHeader } from './components/StatsHeader';
import { UserList } from './components/UserList';

function LocaleSample() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const onChange = () => setTick((n) => n + 1);
    window.addEventListener('stateflip-locale', onChange);
    return () => window.removeEventListener('stateflip-locale', onChange);
  }, []);
  const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
    new Date('2026-03-14T12:00:00Z'),
  );
  const amount = new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'EUR',
  }).format(1284.5);
  return (
    <p className="muted" data-stateflip-id="Locale">
      <span key={tick}>
        {date} · {amount}
      </span>
    </p>
  );
}

export function App() {
  const [reloadKey, setReloadKey] = useState(0);
  const [showTeam, setShowTeam] = useState(true);

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>Team dashboard</h1>
          <p className="muted">
            Press <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>U</kbd> to open StateFlip.
          </p>
          <LocaleSample />
          <p className="clip" data-stateflip-id="Clip">
            verylongunbrokenidentifierthatshouldclipinsideitsbox@stateflip.dev
          </p>
        </div>
        <div className="topbar-actions">
          <button className="btn" onClick={() => setShowTeam((v) => !v)}>
            {showTeam ? 'Hide' : 'Show'} team list
          </button>
          <button className="btn" onClick={() => setReloadKey((k) => k + 1)}>
            Reload data
          </button>
        </div>
      </header>

      <main key={reloadKey}>
        <StatsHeader />
        <div className="grid">
          {showTeam ? (
            <UserList />
          ) : (
            <section className="card muted">Team list hidden.</section>
          )}
          <div className="stack">
            <ProfileCard />
            <section className="card">
              <h2>Cart</h2>
              <StateBoundary
                id="Cart"
                loading={<CartSkeleton />}
                empty={<EmptyCart />}
                error={<CartError />}
              >
                <Cart />
              </StateBoundary>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
