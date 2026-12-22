import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api';
import useAsync from '../../hooks/useAsync';
import Avatar from '../../components/Avatar';
import ErrorState from '../../components/ErrorState';
import StatusBadge from '../../components/StatusBadge';
import { KIND_LABELS, fmtDate } from '../../utils';
import { useAdminError } from './util';

const FILTERS = [['all', 'All'], ['mess', 'Has mess'], ['nomess', 'No mess'], ['none', 'No registrations'], ['admin', 'Admins']];
const ACTIVE = ['pending', 'approved'];
const activeMess = p => p.registrations.find(r => r.kind === 'mess' && ACTIVE.includes(r.status));

/** Inline mess picker for a participant who has none. */
function QuickMess({ person, options, onDone }) {
  const fail = useAdminError();
  const [mess, setMess] = useState('');
  const [busy, setBusy] = useState(false);
  const assign = async () => {
    const name = options.find(o => String(o.id) === mess)?.name;
    if (!window.confirm(`Put ${person.name || person.email} in ${name}? It is approved straight away.`)) return;
    setBusy(true);
    try { await api.admin.assignMess(person.email, mess); toast.success('Mess assigned'); onDone(); }
    catch (x) { fail(x); }
    finally { setBusy(false); }
  };
  return <span className="row-inline">
    <select aria-label={`Mess for ${person.name}`} value={mess} onChange={e => setMess(e.target.value)}>
      <option value="">Assign mess…</option>
      {options.map(o => <option key={o.id} value={String(o.id)}>{o.name}</option>)}
    </select>
    {mess && <button className="link-btn" disabled={busy} onClick={assign}>{busy ? '…' : 'Assign'}</button>}
  </span>;
}

export default function ParticipantsTab() {
  const people = useAsync(api.admin.participants, []);
  const options = useAsync(api.getMessOptions, []);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (people.data || []).filter(p => {
      if (q && ![p.name, p.email, p.phone, p.college].some(v => String(v || '').toLowerCase().includes(q))) return false;
      if (filter === 'mess') return !!activeMess(p);
      if (filter === 'nomess') return !activeMess(p) && p.role !== 'admin';
      if (filter === 'none') return p.registrations.length === 0;
      if (filter === 'admin') return p.role === 'admin';
      return true;
    });
  }, [people.data, query, filter]);

  const total = people.data?.length || 0;
  const withMess = (people.data || []).filter(activeMess).length;

  return (
    <div>
      <div className="row">
        <h2>Participants</h2>
        <button className="btn-slash" onClick={people.reload}>Refresh</button>
      </div>
      {people.data && <p className="muted">{total} account(s), {withMess} with a mess. Showing {rows.length}.</p>}
      <div className="chips" role="tablist" aria-label="Filter participants">
        {FILTERS.map(([k, l]) => <button key={k} role="tab" aria-selected={filter === k} className={`chip ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>{l}</button>)}
      </div>
      <div className="filters">
        <label>Search <input type="search" placeholder="Name, email, phone or college" value={query} onChange={e => setQuery(e.target.value)} /></label>
      </div>
      {people.error ? <ErrorState message={people.error.message} onRetry={people.reload} />
        : !people.data ? <div className="skeleton" style={{ height: 160 }} />
        : rows.length === 0 ? <p>No one matches.</p> : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Photo</th><th>Participant</th><th>College</th><th>Registrations</th><th>Mess</th><th>Check-ins</th><th>Joined</th></tr>
              </thead>
              <tbody>
                {rows.map(p => {
                  const mess = activeMess(p);
                  return (
                    <tr key={p.id}>
                      <td>{p.photoUrl ? <a className="avatar-link" href={p.photoUrl} target="_blank" rel="noreferrer" title="Open full size"><Avatar name={p.name} photoUrl={p.photoUrl} /></a>
                        : <Avatar name={p.name} />}</td>
                      <td>
                        {p.name}{p.role === 'admin' && <small> (admin)</small>}
                        <br /><small>{p.email}</small>
                        {p.phone && <><br /><small>{p.phone}</small></>}
                      </td>
                      <td>{p.college}{p.state && <><br /><small>{p.state}</small></>}</td>
                      <td>
                        {p.registrations.length === 0 ? '—' : p.registrations.filter(r => r.kind !== 'mess').map(r => (
                          <div key={r.id}><small>{KIND_LABELS[r.kind] || r.kind}: {r.name || '—'}</small> <StatusBadge status={r.status} /></div>
                        ))}
                      </td>
                      <td>
                        {mess ? <>{mess.name || mess.messOption} <StatusBadge status={mess.status} /></>
                          : options.data?.length ? <QuickMess person={p} options={options.data} onDone={people.reload} /> : '—'}
                      </td>
                      <td>{p.checkIns}</td>
                      <td>{fmtDate(p.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
}
