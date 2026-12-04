import '../styles/workshop-orbit.css';
import api from '../api';
import useAsync from '../hooks/useAsync';
import WorkshopCard from '../components/WorkshopCard';
import WorkshopWheel from '../components/WorkshopWheel';
import ErrorState from '../components/ErrorState';


export default function Workshops() {
  const { data, error, reload } = useAsync(api.getWorkshops, []);
  const sorted = data ? [...data].sort((a, b) => new Date(a.startTime) - new Date(b.startTime)) : [];
  return (
    <section className="page orbit-page world-workshops workshop-port" aria-labelledby="workshop-title">
      <WorkshopWheel />
      {error ? <ErrorState message={error.message} onRetry={reload} /> : !data ? (
        <div className="grid-cards" aria-busy="true">{[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 280 }} />)}</div>
      ) : sorted.length ? (
        <section className="workshop-gallery" aria-labelledby="upcoming-sessions">
          <h2 id="upcoming-sessions">Timetable <span>{sorted.length} {sorted.length === 1 ? 'session' : 'sessions'}</span></h2>
          <div className="workshop-grid">
            {sorted.map(workshop => <WorkshopCard key={workshop.id} workshop={workshop} />)}
          </div>
        </section>
      ) : <p>No workshops scheduled yet. Check back soon.</p>}
    </section>
  );
}
