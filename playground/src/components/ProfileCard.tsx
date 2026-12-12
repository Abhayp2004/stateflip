import { useUIState } from 'stateflip';
import type { mockData } from '../../mock-data';
import { useFetch } from '../useFetch';

type Profile = typeof mockData.profile;

/**
 * Deliberately fragile in RTL: the online dot and the detail icons use physical
 * `left` / `padding-left` instead of logical properties, so they end up on the wrong side.
 */
export function ProfileCard() {
  const { loading, error, data, reload } = useUIState(
    'ProfileCard',
    useFetch<Partial<Profile>>('/api/profile'),
    { label: 'Profile card' },
  );

  return (
    <section className="card profile" data-stateflip-id="ProfileCard">
      <h2>Your profile</h2>
      {loading ? (
        <div className="profile-body" aria-busy="true">
          <div className="avatar avatar-lg skeleton-circle" />
          <div style={{ flex: 1 }}>
            <div className="skeleton" style={{ width: '60%' }} />
            <div className="skeleton" style={{ width: '40%', marginTop: 8 }} />
          </div>
        </div>
      ) : error ? (
        <div className="state state-error" role="alert">
          <strong>Profile failed to load.</strong>
          <button className="btn" onClick={reload}>
            Retry
          </button>
        </div>
      ) : !data?.name ? (
        <div className="state">
          <strong>No profile yet</strong>
          <p>Add your name and role so teammates know who you are.</p>
          <button className="btn btn-primary">Set up profile</button>
        </div>
      ) : (
        <>
          <div className="profile-body">
            <div className="profile-avatar">
              <div className="avatar avatar-lg">{data.name.slice(0, 1)}</div>
              <span className="online-dot" aria-label="Online" />
            </div>
            <div>
              <div className="user-name">{data.name}</div>
              <div className="muted">{data.role ?? 'Role not set'}</div>
            </div>
          </div>
          <ul className="details">
            <li className="detail detail-mail">{data.email ?? 'No email on file'}</li>
            <li className="detail detail-pin">{data.location ?? 'Location unknown'}</li>
          </ul>
          <p className="bio">{data.bio ?? 'No bio yet.'}</p>
        </>
      )}
    </section>
  );
}
