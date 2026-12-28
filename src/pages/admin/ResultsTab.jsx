import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import toast from 'react-hot-toast';
import api from '../../api';
import { Winners } from '../../components/Medals';
import ErrorState from '../../components/ErrorState';
import useAsync from '../../hooks/useAsync';
import { span } from '../../live';
import { fmtDate, fmtTime } from '../../utils';
import { useAdminError } from './util';

const row = place => ({ place, name: '', college: '' });
const PLACES = [[1, '1st place'], [2, '2nd place'], [3, '3rd place'], [0, 'Special mention']];

/** Enter who won. The site shows it, and sets off fireworks on the island, within a minute. */
export default function ResultsTab() {
  const { data, error, reload } = useAsync(api.getEvents);
  const [editing, setEditing] = useState(null);
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!data) return <div className="skeleton" style={{ height: 200 }} />;
  const events = [...data].sort((a, b) => (span(a).from || Infinity) - (span(b).from || Infinity));
  const event = events.find(e => e.id === editing);
  return <div>
    <div className="row"><h2>Results</h2><Link className="btn btn-blue btn-small" to="/?preview">Preview the site during the fest</Link></div>
    {event && <ResultsForm key={event.id} event={event} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    {!events.length ? <p>Add events first.</p> : <ul className="reg-list">{events.map(e => <li key={e.id} className="panel">
      <div><b>{e.name}</b><br /><small className="muted">{e.startTime ? `${fmtDate(e.startTime)}, ${fmtTime(e.startTime)}` : 'No start time'}{!e.winners.length && ' · No results yet'}</small>
        {e.winners.length > 0 && <Winners winners={e.winners} />}</div>
      <button type="button" className="link-btn" onClick={() => { setEditing(e.id); window.scrollTo({ top: 0 }); }}>{e.winners.length ? 'Change' : 'Enter results'}</button>
    </li>)}</ul>}
  </div>;
}

function ResultsForm({ event, onClose, onSaved }) {
  const [rows, setRows] = useState(() => event.winners.length ? event.winners : [1, 2, 3].map(row));
  const [busy, setBusy] = useState(false);
  const [entrants, setEntrants] = useState([]);
  const fail = useAdminError();
  // Suggest the people and teams who registered. Results can be typed in without this list.
  useEffect(() => {
    api.admin.registrations({ kind: 'event', targetId: event.id, status: 'approved' })
      .then(list => setEntrants(list.map(r => ({ name: r.teamName || r.participantName, college: r.college })).filter(e => e.name))).catch(() => {});
  }, [event.id]);

  const set = (i, change) => setRows(list => list.map((r, j) => j === i ? { ...r, ...change } : r));
  const setName = (i, name) => {
    const known = entrants.find(e => e.name === name);
    set(i, known ? { name, college: known.college } : { name });
  };
  const save = async winners => {
    setBusy(true);
    try {
      await api.admin.events.results(event.id, winners);
      toast.success(winners.length ? 'Results announced' : 'Results removed');
      onSaved();
    } catch (e) { fail(e); setBusy(false); }
  };
  const filled = rows.some(r => r.name.trim());
  return <form className="panel results-form" onSubmit={e => { e.preventDefault(); save(rows); }}>
    <h3>Results of {event.name}</h3>
    <p className="muted">Everyone can see these names. Leave a row empty to skip it. Spell each college the same way every time, so its medals add up.</p>
    <datalist id="entrants">{entrants.map((e, i) => <option key={i} value={e.name}>{e.college}</option>)}</datalist>
    <datalist id="colleges">{[...new Set(entrants.map(e => e.college).filter(Boolean))].map(c => <option key={c} value={c} />)}</datalist>
    {rows.map((r, i) => <div className="row-inline" key={i}>
      <select aria-label={`Place, row ${i + 1}`} value={r.place} onChange={e => set(i, { place: Number(e.target.value) })}>{PLACES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      <input aria-label={`Winner or team, row ${i + 1}`} placeholder="Name or team" list="entrants" maxLength={120} value={r.name} onChange={e => setName(i, e.target.value)} />
      <input aria-label={`College, row ${i + 1}`} placeholder="College" list="colleges" maxLength={160} value={r.college} onChange={e => set(i, { college: e.target.value })} />
      <button type="button" className="link-btn" onClick={() => setRows(list => list.filter((_, j) => j !== i))}>Remove</button>
    </div>)}
    <button type="button" className="link-btn" onClick={() => setRows(list => [...list, row(0)])}>+ Add a row</button>
    <div className="row">
      <button type="button" className="link-btn" disabled={busy} onClick={onClose}>Cancel</button>
      {event.winners.length > 0 && <button type="button" className="link-btn danger" disabled={busy} onClick={() => { if (window.confirm(`Take down the results of "${event.name}"?`)) save([]); }}>Take down results</button>}
      <button className="btn" disabled={busy || !filled}>{busy ? 'Saving…' : event.winners.length ? 'Save changes' : 'Announce results'}</button>
    </div>
  </form>;
}
