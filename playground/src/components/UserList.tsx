import { useState } from 'react';
import { useUIState } from 'stateflip';
import type { mockData } from '../../mock-data';
import { useFetch } from '../useFetch';

type User = (typeof mockData.users)[number];

export function UserList() {
  const [query, setQuery] = useState('');
  const { loading, error, data, reload } = useUIState(
    'UserList',
    useFetch<User[]>('/api/users'),
    {
      label: 'User list',
      states: ['loading', 'empty', 'error', 'success', 'partial'],
    },
  );

  const users = (data ?? []).filter((u) =>
    (u.name ?? '').toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <section className="card" data-stateflip-id="UserList">
      <header className="card-header">
        <h2>Team members</h2>
        <input
          className="input"
          type="search"
          placeholder="Filter by name"
          aria-label="Filter team members"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </header>

      {loading ? (
        <ul className="users" aria-busy="true" aria-label="Loading team members">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="user">
              <div className="avatar skeleton-circle" />
              <div style={{ flex: 1 }}>
                <div className="skeleton" style={{ width: '45%' }} />
                <div className="skeleton" style={{ width: '30%', marginTop: 6 }} />
              </div>
            </li>
          ))}
        </ul>
      ) : error ? (
        <div className="state state-error" role="alert">
          <strong>Couldn't load your team.</strong>
          <p>{error.message}</p>
          <button className="btn" onClick={reload}>
            Try again
          </button>
        </div>
      ) : !data || data.length === 0 ? (
        <div className="state">
          <strong>No teammates yet</strong>
          <p>Invite people to start collaborating.</p>
          <button className="btn btn-primary">Invite teammate</button>
        </div>
      ) : (
        <ul className="users">
          {users.map((user, i) => (
            <li key={user.id ?? i} className="user">
              <div className="avatar">{(user.name ?? '?').slice(0, 1)}</div>
              <div className="user-text">
                <div className="user-name">{user.name ?? 'Unnamed teammate'}</div>
                <div className="muted">{user.role ?? 'No role'}</div>
              </div>
              <span className={`status status-${user.status}`}>{user.status}</span>
            </li>
          ))}
          {users.length === 0 && <li className="muted">No one matches “{query}”.</li>}
        </ul>
      )}
    </section>
  );
}
