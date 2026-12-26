import DestinationPage from '../components/DestinationPage';
import { useEffect, useState, useCallback, useMemo } from 'react';
import api from '../api';
import EventCard from '../components/EventCard';
import ErrorState from '../components/ErrorState';

export default function Events() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState(null);
  const [cat, setCat] = useState('All');

  const load = useCallback(() => { setError(null); setEvents(null); api.getEvents().then(setEvents).catch(e => setError(e.message)); }, []);
  useEffect(load, [load]);
  const cats = useMemo(() => ['All', ...new Set((events || []).map(e => e.category))], [events]);
  const shown = (events || []).filter(e => cat === 'All' || e.category === cat);

  return (
    <DestinationPage world="events">
      {error ? <ErrorState message={error} onRetry={load} /> : !events ? (
        <div className="card-grid" aria-busy="true">{[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 320 }} />)}</div>
      ) : events.length === 0 ? <p>No events yet. Check back soon.</p> : (
        <>
          <div className="chips" role="group" aria-label="Filter by category">
            {cats.map(c => <button key={c} aria-pressed={c === cat} className={`chip ${c === cat ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}
          </div>
          <div className="card-grid">{shown.map((event, i) => <EventCard key={event.id} event={event} first={i === 0} />)}</div>
        </>
      )}
    </DestinationPage>
  );
}
