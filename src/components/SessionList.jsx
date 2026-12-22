import '../styles/workshop-orbit.css';
import api from '../api';
import useAsync from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import useRegisterFlow from '../hooks/useRegisterFlow';
import useResumeRegistration from '../hooks/useResumeRegistration';
import WorkshopCard from './WorkshopCard';
import ErrorState from './ErrorState';
import PaymentModal from './PaymentModal';
import { sameId } from '../utils';

/**
 * Dated sessions with limited seats, and registration for them.
 * kind: 'workshop' | 'pronite'; path: this page's URL; unit: what one entry is called.
 * Pass open={false} to show the sessions before registration opens.
 */
export default function SessionList({ kind, path, load, heading, unit, empty, open = true }) {
  const { data, error, reload } = useAsync(load, []);
  const sorted = data ? [...data].sort((a, b) => new Date(a.startTime) - new Date(b.startTime)) : [];
  const { user } = useAuth();
  const flow = useRegisterFlow();
  const mine = useAsync(() => user ? api.myRegistrations() : Promise.resolve([]), [user]);
  const currentFor = id => mine.data?.find(r => r.kind === kind && sameId(r.targetId, id) && r.status !== 'rejected');
  const register = s => flow.start({ id: s.id, name: s.title, amount: s.fee }, `${path}?register=${s.id}`);
  useResumeRegistration(!!(user && data && mine.data), id => {
    const session = data.find(s => sameId(s.id, id));
    if (open && session && session.seatsLeft > 0 && !session.registrationUrl && !currentFor(id)) register(session);
  });

  return <>
    {error ? <ErrorState message={error.message} onRetry={reload} /> : !data ? (
      <div className="grid-cards" aria-busy="true">{[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 280 }} />)}</div>
    ) : sorted.length ? (
      <section className="workshop-gallery" aria-labelledby="upcoming-sessions">
        <h2 id="upcoming-sessions">{heading} <span>{sorted.length} {sorted.length === 1 ? unit : `${unit}s`}</span></h2>
        <div className="workshop-grid">
          {sorted.map(session => <WorkshopCard key={session.id} kind={kind} workshop={session} current={currentFor(session.id)}
            open={open} onRegister={() => register(session)} checking={!!user && mine.loading} />)}
        </div>
      </section>
    ) : <p>{empty}</p>}
    {flow.target && <PaymentModal kind={kind} target={flow.target} onClose={flow.close} onSuccess={() => { mine.reload(); reload(); }} />}
  </>;
}
