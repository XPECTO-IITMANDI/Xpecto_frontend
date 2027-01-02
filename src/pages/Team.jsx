import '../styles/team.css';
import DestinationPage from '../components/DestinationPage';
import { Link } from 'react-router';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import useAsync from '../hooks/useAsync';
import ErrorState from '../components/ErrorState';
import { compareByPreferredOrder, TEAM_ROLE_ORDER } from '../utils';

function Card({ m, isAdmin }) {
  const initials = m.name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('');
  return (
    <article className="crew-card">
      <div className="crew-card-image">
        <span className="crew-initials" aria-hidden="true">{initials}</span>
        {m.photoUrl && <img key={m.photoUrl} src={m.photoUrl} alt={m.name} loading="lazy" decoding="async"
          onError={event => { event.currentTarget.hidden = true; }} />}
        {isAdmin && <Link to={`/admin?tab=team&id=${m.id}`} className="edit-pencil" aria-label={`Edit ${m.name}`}>✎</Link>}
      </div>
      <div className="crew-caption">
        {m.role && <p className="crew-role">{m.role}</p>}
        <h3>{m.name}</h3>
        {m.department && <p className="crew-department">{m.department}</p>}
        {(m.linkedinUrl || m.email) && <div className="crew-contacts">
          {m.linkedinUrl && <a href={m.linkedinUrl} target="_blank" rel="noreferrer noopener" aria-label={`${m.name} on LinkedIn`}>LinkedIn</a>}
          {m.email && <a href={`mailto:${m.email}`} aria-label={`Email ${m.name}`}>Email</a>}
        </div>}
      </div>
    </article>
  );
}

export default function Team() {
  const { data, error, reload } = useAsync(api.getTeam, []);
  const { isAdmin } = useAuth();
  const groups = data ? [...data.reduce((grouped, member) => {
    const role = member.role.trim() || 'Unassigned';
    grouped.set(role, [...(grouped.get(role) || []), member]);
    return grouped;
  }, new Map())].sort(([a], [b]) => compareByPreferredOrder(TEAM_ROLE_ORDER, a, b)) : [];
  return (
    <DestinationPage world="team">
      {error ? <ErrorState message={error.message} onRetry={reload} /> : !data ? (
        <div className="crew-grid" aria-busy="true">{[1, 2, 3, 4].map(i => <div key={i} className="skeleton" style={{ height: 300 }} />)}</div>
      ) : data.length === 0 ? <p className="panel empty-note">Team will be announced soon.</p> : groups.map(([role, members]) => {
        const list = members.sort((a, b) => a.order - b.order);
        return list.length > 0 && (
          <div key={role}>
            <h2 className="section-title">{role}</h2>
            <div className="crew-grid">{list.map(m => <Card key={m.id} m={m} isAdmin={isAdmin} />)}</div>
          </div>
        );
      })}
    </DestinationPage>
  );
}
