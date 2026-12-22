import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { fmtTime, fmtMoney, dayMon } from '../utils';
import '../styles/event-ticket.css';

export default function EventCard({ event, index = 0 }) {
  const { isAdmin } = useAuth();
  const { id, name, category, venue, startTime, endTime, registrationOpen, imageUrl } = event;
  const { d, m } = dayMon(startTime);
  const backdrops = ['/intro-orbit.jpg', '/galaxy-cover.jpg', '/space-bg.jpg'];
  return <article className="event-ticket">
    {isAdmin && <Link to={`/admin?tab=events&id=${id}`} className="edit-pencil" aria-label={`Edit ${name}`}>✎</Link>}
    <div className="ticket-poster">
      <img src={imageUrl || backdrops[index % backdrops.length]} alt="" loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : "auto"} decoding="async" />
      <div className="ticket-topline">
        {category && <span>{category}</span>}
        {startTime && <time dateTime={startTime}><b>{d}</b>{m}</time>}
      </div>
      <h3><Link to={`/events/${id}`}>{name}</Link></h3>
    </div>
    <div className="ticket-body">
      {venue && <p className="ticket-venue"><span aria-hidden="true">⌖</span>{venue}</p>}
      {startTime && <p className="ticket-time">{fmtTime(startTime)}{endTime && ` – ${fmtTime(endTime)}`} IST</p>}
      {(event.contact?.name || event.contact?.phone) && <p>Event POC · {[event.contact.name, event.contact.phone].filter(Boolean).join(" · ")}</p>}
      <dl className="ticket-values">
        <div><dt>Prize pool</dt><dd>{fmtMoney(event.prizePool)}</dd></div>
        <div><dt>Entry fee</dt><dd>{event.registrationFee ? fmtMoney(event.registrationFee) : 'Free'}</dd></div>
      </dl>
    </div>
    <div className="ticket-actions">
      <Link to={`/events/${id}`}>Explore</Link>
      {!registrationOpen ? <button disabled>Closed</button> : event.registrationUrl ? <a href={event.registrationUrl}>Register</a> : <Link to={`/events/${id}?register=${id}`}>Register</Link>}
    </div>
  </article>;
}
