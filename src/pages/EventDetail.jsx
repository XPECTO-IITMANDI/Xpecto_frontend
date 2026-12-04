import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import ErrorState from '../components/ErrorState';
import { fmtDate, fmtTime, fmtMoney } from '../utils';
import '../styles/event-ticket.css';

const Block = ({ className = '', children }) => <section className={`dsec ${className}`}>{children}</section>;

export default function EventDetail() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const [e, setE] = useState(null);
  const [error, setError] = useState(null);


  const load = useCallback(() => { setError(null); setE(null); api.getEvent(id).then(setE).catch(x => setError(x.code === 'NOT_FOUND' ? 'This event does not exist.' : x.message)); }, [id]);
  useEffect(load, [load]);

  if (error) return <section className="page"><ErrorState message={error} onRetry={load} /></section>;
  if (!e) return <section className="page" aria-busy="true"><div className="skeleton" style={{ height: 300 }} /></section>;

  return (
    <section className="page orbit-page detail world-events event-detail" style={{ "--ink": "#ffab78" }}>
      <Link className="event-back" to="/events">← All events</Link>
      <header className="event-detail-cover">
        {isAdmin && <Link to={`/admin?tab=events&id=${e.id}`} className="edit-pencil" aria-label="Edit event">✎</Link>}
        {e.imageUrl && <img key={e.imageUrl} src={e.imageUrl} alt="" fetchPriority="high" className="event-cover-image" onError={ev => { ev.currentTarget.hidden = true; }} />}
        <div className="event-detail-heading">
          {e.category && <p className="event-category">{e.category}</p>}
          <h1 className="rift-detail-title">{e.name}</h1>
          {e.venue && <p className="event-venue">{e.venue}</p>}
        </div>
      </header>
      <div className="event-booking-bar">
        <dl className="event-facts">
          {e.startTime && <div><dt>Schedule · IST</dt><dd><time dateTime={e.startTime}>{fmtDate(e.startTime)} · {fmtTime(e.startTime)}</time>{e.endTime && <> – <time dateTime={e.endTime}>{fmtDate(e.startTime) !== fmtDate(e.endTime) && `${fmtDate(e.endTime)} · `}{fmtTime(e.endTime)}</time></>}</dd></div>}
          <div><dt>Team size</dt><dd>{e.teamSize.min === e.teamSize.max ? e.teamSize.min : `${e.teamSize.min}–${e.teamSize.max}`}</dd></div>
          <div><dt>Entry fee</dt><dd>{e.registrationFee ? fmtMoney(e.registrationFee) : 'Free'}</dd></div>
        </dl>
        {e.registrationOpen && e.registrationUrl ? <a className="event-register" href={e.registrationUrl}>Register</a> : <button className="event-register" disabled>{e.registrationOpen ? "Registration link coming soon" : "Registration closed"}</button>}
      </div>
      {e.description && <Block className="mt"><h2>About</h2><p>{e.description}</p></Block>}
      {e.rules && <Block className="mt"><h2>Rules</h2><p style={{ whiteSpace: 'pre-line' }}>{e.rules}</p></Block>}
      {(e.prizePool > 0 || e.prizeBreakdown.length > 0) && <Block className="mt">
        <h2>Prizes · {fmtMoney(e.prizePool)}</h2>
        <ul className="prizes">{e.prizeBreakdown.map((p, i) => <li key={`${p.position}-${i}`}><b>{p.position}</b> {fmtMoney(p.amount)}</li>)}</ul>
      </Block>}
      {(e.contact.name || e.contact.phone) && <Block className="mt"><h2>Event point of contact</h2><p>{[e.contact.name, e.contact.phone].filter(Boolean).join(' · ')}</p></Block>}
    </section>
  );
}
