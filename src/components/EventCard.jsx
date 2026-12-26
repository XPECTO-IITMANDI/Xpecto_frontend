import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { fmtTime, fmtMoney, dayMon } from '../utils';
import { cardArt, cardTint } from '../village/cardArt';
import Icon from './Icon';
import '../styles/cards.css';

export default function EventCard({ event, first = false }) {
  const { isAdmin } = useAuth();
  const { id, name, category, venue, startTime, endTime, registrationOpen, imageUrl, contact } = event;
  const { d, m } = dayMon(startTime);
  return <article className="card" style={{ '--tint': cardTint(category) }}>
    {isAdmin && <Link to={`/admin?tab=events&id=${id}`} className="edit-pencil" aria-label={`Edit ${name}`}>✎</Link>}
    <div className="card-art" data-photo={!!imageUrl}>
      <img src={imageUrl || cardArt(`${name} ${category}`)} alt="" loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'} decoding="async" />
      {startTime && <time className="card-date" dateTime={startTime}><b>{d}</b>{m}</time>}
      {category && <span className="card-tag">{category}</span>}
    </div>
    <h3 className="card-name"><Link to={`/events/${id}`}>{name}</Link></h3>
    <div className="card-body">
      {venue && <p><Icon name="pin" size={16} />{venue}</p>}
      {startTime && <p><Icon name="clock" size={16} />{fmtTime(startTime)}{endTime && ` – ${fmtTime(endTime)}`} IST</p>}
      {(contact?.name || contact?.phone) && <p><Icon name="user" size={16} />{[contact.name, contact.phone].filter(Boolean).join(' · ')}</p>}
      <dl className="card-stats">
        <div><dt><Icon name="trophy" size={16} />Prize pool</dt><dd>{fmtMoney(event.prizePool)}</dd></div>
        <div><dt><Icon name="coin" size={16} />Entry fee</dt><dd>{event.registrationFee ? fmtMoney(event.registrationFee) : 'Free'}</dd></div>
      </dl>
    </div>
    <div className="card-actions">
      <Link className="btn btn-blue" to={`/events/${id}`}>Details</Link>
      {!registrationOpen ? <button className="btn" disabled>Closed</button> : event.registrationUrl ? <a className="btn" href={event.registrationUrl}>Register</a> : <Link className="btn" to={`/events/${id}?register=${id}`}>Register</Link>}
    </div>
  </article>;
}
