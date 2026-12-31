import { useUIState } from 'stateflip';
import type { mockData } from '../../mock-data';
import { useFetch } from '../useFetch';

type Stat = (typeof mockData.stats)[number];

/**
 * Deliberately fragile: labels never wrap inside fixed-width cards,
 * so turning on "Long text" makes them spill into the next card.
 */
export function StatsHeader() {
  return (
    <div data-stateflip-id="Stats">
      <StatsContent />
    </div>
  );
}

function StatsContent() {
  const { loading, error, data, reload } = useUIState(
    'Stats',
    useFetch<Stat[]>('/api/stats'),
    {
      label: 'Stats header',
    },
  );

  if (loading) {
    return (
      <div className="stats" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="stat">
            <div className="skeleton" style={{ width: '70%' }} />
            <div className="skeleton skeleton-lg" style={{ width: '40%' }} />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="banner banner-error" role="alert">
        Stats are unavailable right now. <button onClick={reload}>Retry</button>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="banner">No activity yet. Stats appear after your first week.</div>
    );
  }

  return (
    <div className="stats">
      {data.map((stat, i) => (
        <div key={i} className="stat">
          <div className="stat-label">{stat.label}</div>
          <div className="stat-value">{stat.value}</div>
        </div>
      ))}
    </div>
  );
}
