import { Link } from 'react-router';
import DestinationPage from '../components/DestinationPage';
import ErrorState from '../components/ErrorState';
import MedalTable, { Winners } from '../components/Medals';
import { useLive } from '../context/LiveContext';
import { withResults } from '../live';

export default function Results() {
  const { events, error, reload } = useLive();
  const announced = withResults(events);
  return <DestinationPage world="events" title="Results" chapter={false}>
    {error ? <ErrorState message={error.message} onRetry={reload} />
      : !events ? <div className="skeleton" style={{ height: 320 }} aria-busy="true" />
      : !announced.length ? <p className="panel empty-note">No results yet. Winners appear here as soon as they are announced.<br /><Link className="btn" to="/events">Browse events</Link></p>
      : <>
        <MedalTable events={announced} />
        <h2 className="section-title">Winners</h2>
        <div className="results-grid">{announced.map(event => <section key={event.id} className="panel">
          <h3><Link to={`/events/${event.id}`}>{event.name}</Link></h3>
          <Winners winners={event.winners} />
        </section>)}</div>
      </>}
  </DestinationPage>;
}
