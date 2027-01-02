import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useClock } from '../context/LiveContext';
import ErrorState from '../components/ErrorState';
import { Winners } from '../components/Medals';
import { isLive, isOver, span } from '../live';
import useAsync from '../hooks/useAsync';
import useRegisterFlow from '../hooks/useRegisterFlow';
import useResumeRegistration from '../hooks/useResumeRegistration';
import { cardArt, cardTint } from '../village/cardArt';
import Icon from '../components/Icon';
import PaymentModal from '../components/PaymentModal';
import { sameId, fmtDate, fmtTime, fmtMoney } from '../utils';
import '../styles/event-detail.css';
import { orDrawn } from '../lib/photo';

export default function EventDetail() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const { now } = useClock();
  const [e, setE] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => { setError(null); setE(null); api.getEvent(id).then(setE).catch(x => setError(x.code === 'NOT_FOUND' ? 'This event does not exist.' : x.message)); }, [id]);
  useEffect(load, [load]);

  const flow = useRegisterFlow();
  const mine = useAsync(() => user ? api.myRegistrations() : Promise.resolve([]), [user]);
  const current = mine.data?.find(r => r.kind === 'event' && sameId(r.targetId, id) && r.status !== 'rejected');
  const register = () => flow.start({ id: e.id, name: e.name, amount: e.registrationFee, teamSize: e.teamSize }, `/events/${e.id}?register=${e.id}`);
  useResumeRegistration(!!(user && e && mine.data), () => { if (e.registrationOpen && !e.registrationUrl && !current && !e.winners.length && !isOver(e, now)) register(); });

  if (error) return <section className="page"><ErrorState message={error} onRetry={load} /></section>;
  if (!e) return <section className="page" aria-busy="true"><div className="skeleton" style={{ height: 300 }} /></section>;
  const done = e.winners.length > 0;

  return (
    <section className="page place-page event-detail" style={{ '--tint': cardTint(e.category) }}>
      <Link className="event-back" to="/events">← All events</Link>
      <header className="event-cover" data-photo={!!e.imageUrl}>
        {isAdmin && <Link to={`/admin?tab=events&id=${e.id}`} className="edit-pencil" aria-label="Edit event">✎</Link>}
        <img key={e.imageUrl} src={e.imageUrl || cardArt(`${e.name} ${e.category}`)} alt="" fetchPriority="high" onError={orDrawn(e.imageUrl && cardArt(`${e.name} ${e.category}`))} />
        <div>
          {!done && isLive(span(e), now) && <p className="live-tag">Live now</p>}
          {e.category && <p className="card-tag">{e.category}</p>}
          <h1>{e.name}</h1>
          {e.venue && <p className="event-venue"><Icon name="pin" />{e.venue} · <Link to={`/map?venue=${encodeURIComponent(e.venue)}`}>Show on map</Link></p>}
        </div>
      </header>
      <div className="panel event-booking">
        <dl className="event-facts">
          {e.startTime && <div><dt>Schedule · IST</dt><dd><time dateTime={e.startTime}>{fmtDate(e.startTime)} · {fmtTime(e.startTime)}</time>{e.endTime && <> – <time dateTime={e.endTime}>{fmtDate(e.startTime) !== fmtDate(e.endTime) && `${fmtDate(e.endTime)} · `}{fmtTime(e.endTime)}</time></>}</dd></div>}
          <div><dt>Team size</dt><dd>{e.teamSize.min === e.teamSize.max ? e.teamSize.min : `${e.teamSize.min}–${e.teamSize.max}`}</dd></div>
          <div><dt>Entry fee</dt><dd>{e.registrationFee ? fmtMoney(e.registrationFee) : 'Free'}</dd></div>
        </dl>
        {current ? <Link className="btn btn-gold btn-big" to="/qrs">{current.status === 'approved' ? 'Registered: check in' : 'Registered: awaiting approval'}</Link>
          : done ? <Link className="btn btn-gold btn-big" to="/results">All results</Link>
          : isOver(e, now) ? <button className="btn btn-big" disabled>Finished</button>
          : !e.registrationOpen ? <button className="btn btn-big" disabled>Registration closed</button>
          : e.registrationUrl ? <a className="btn btn-big" href={e.registrationUrl}>Register</a>
          : <button className="btn btn-big" onClick={register} disabled={!!user && mine.loading}>Register</button>}
      </div>
      <div className="event-sections">
        {done && <section className="panel"><h2>Winners</h2><Winners winners={e.winners} /></section>}
        {(e.prizePool > 0 || e.prizeBreakdown.length > 0) && <section className="panel event-prizes">
          <h2><Icon name="trophy" size={26} />Prizes · {fmtMoney(e.prizePool)}</h2>
          <ol className="prizes">{e.prizeBreakdown.map((p, i) => <li key={`${p.position}-${i}`}><b>{p.position}</b><span>{fmtMoney(p.amount)}</span></li>)}</ol>
        </section>}
        {e.description && <section className="panel"><h2>About</h2><p>{e.description}</p></section>}
        {e.rules && <section className="panel"><h2>Rules</h2><p style={{ whiteSpace: 'pre-line' }}>{e.rules}</p></section>}
        {(e.contact.name || e.contact.phone) && <section className="panel"><h2>Event point of contact</h2><p>{[e.contact.name, e.contact.phone].filter(Boolean).join(' · ')}</p></section>}
      </div>
      {flow.target && <PaymentModal kind="event" target={flow.target} onClose={flow.close} onSuccess={mine.reload} />}
    </section>
  );
}
