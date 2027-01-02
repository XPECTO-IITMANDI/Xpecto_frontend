import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useClock } from '../context/LiveContext';
import { champions, isLive, isOver, span } from '../live';
import { fmtTime, fmtMoney, dayMon } from '../utils';
import { cardArt, cardTint } from '../village/cardArt';
import { orDrawn } from '../lib/photo';
import Icon from './Icon';
import '../styles/cards.css';

export default function EventCard({ event, first = false }) {
  const { isAdmin } = useAuth();
  const { now } = useClock();
  const { id, name, category, venue, startTime, endTime, registrationOpen, imageUrl } = event;
  const { d, m } = dayMon(startTime);
  const winner = champions(event), done = event.winners.length > 0;
  return <article className="card" style={{ '--tint': cardTint(category) }}>
    {isAdmin && <Link to={`/admin?tab=events&id=${id}`} className="edit-pencil" aria-label={`Edit ${name}`}>✎</Link>}
    <div className="card-art" data-photo={!!imageUrl}>
      <img key={imageUrl} src={imageUrl || cardArt(`${name} ${category}`)} alt="" loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'} decoding="async"
        onError={orDrawn(imageUrl && cardArt(`${name} ${category}`))} />
      {startTime && <time className="card-date" dateTime={startTime}><b>{d}</b>{m}</time>}
      {category && <span className="card-tag">{category}</span>}
      {!done && isLive(span(event), now) && <span className="live-tag">Live now</span>}
    </div>
    <div className="card-info">
      <h3 className="card-name"><Link to={`/events/${id}`}>{name}</Link></h3>
      <div className="card-body">
        {startTime && <p><Icon name="clock" size={16} />{fmtTime(startTime)}{endTime && ` – ${fmtTime(endTime)}`}</p>}
        {venue && <p><Icon name="pin" size={16} />{venue}</p>}
        {winner && <p><Icon name="trophy" size={16} />Won by {winner}</p>}
      </div>
      <div className="card-actions">
        <dl className="card-stats">
          {event.prizePool > 0 && <div><dt>Prizes</dt><dd>{fmtMoney(event.prizePool)}</dd></div>}
          <div><dt>Entry</dt><dd>{event.registrationFee ? fmtMoney(event.registrationFee) : 'Free'}</dd></div>
        </dl>
        {done ? <Link className="btn btn-gold" to={`/events/${id}`}>Results</Link> : isOver(event, now) ? <button className="btn" disabled>Finished</button> : !registrationOpen ? <button className="btn" disabled>Closed</button> : event.registrationUrl ? <a className="btn" href={event.registrationUrl}>Register</a> : <Link className="btn" to={`/events/${id}?register=${id}`}>Register</Link>}
      </div>
    </div>
  </article>;
}
