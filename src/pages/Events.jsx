import DestinationPage from '../components/DestinationPage';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import api from '../api';
import EventCard from '../components/EventCard';
import ErrorState from '../components/ErrorState';
import { fmtDay, istDay } from '../utils';

export default function Events() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState(null);
  const [cat, setCat] = useState('All');
  const [params, setParams] = useSearchParams();

  const load = useCallback(() => { setError(null); setEvents(null); api.getEvents().then(setEvents).catch(e => setError(e.message)); }, []);
  useEffect(load, [load]);
  const cats = useMemo(() => ['All', ...new Set((events || []).map(e => e.category))], [events]);
  const days = useMemo(() => [...new Set((events || []).map(e => istDay(e.startTime)).filter(Boolean))].sort(), [events]);
  const day = days.includes(params.get('day')) ? params.get('day') : '';
  const pickDay = value => setParams(value ? { day: value } : {}, { replace: true, preventScrollReset: true });
  const shown = (events || []).filter(e => (cat === 'All' || e.category === cat) && (!day || istDay(e.startTime) === day));

  return (
    <DestinationPage world="events">
      {error ? <ErrorState message={error} onRetry={load} /> : !events ? (
        <div className="card-grid" aria-busy="true">{[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 320 }} />)}</div>
      ) : events.length === 0 ? <p>No events yet. Check back soon.</p> : (
        <>
          <div className="event-filters">
            {days.length > 1 && <div className="chips" role="group" aria-label="Filter by day">
              {['', ...days].map(d => <button key={d} aria-pressed={d === day} className={`chip ${d === day ? 'on' : ''}`} onClick={() => pickDay(d)}>{d ? fmtDay(d).split(', ').at(-1) : 'All days'}</button>)}
            </div>}
            {cats.length > 2 && <div className="field"><label htmlFor="event-category">Category</label>
              <select id="event-category" value={cat} onChange={e => setCat(e.target.value)}>{cats.map(c => <option key={c}>{c}</option>)}</select></div>}
          </div>
          {events.some(e => e.winners.length) && <p><Link className="btn btn-gold" to="/results">See the results</Link></p>}
          {!shown.length && <p>No events match. <button type="button" className="link-btn" onClick={() => { setCat('All'); pickDay(''); }}>Show all events</button></p>}
          {shown.length > 0 && <h2 className="section-title">{cat === 'All' ? 'Competitions' : cat} <span>{shown.length} {shown.length === 1 ? 'event' : 'events'}</span></h2>}
          <div className="card-grid">{shown.map((event, i) => <EventCard key={event.id} event={event} first={i === 0} />)}</div>
        </>
      )}
    </DestinationPage>
  );
}
