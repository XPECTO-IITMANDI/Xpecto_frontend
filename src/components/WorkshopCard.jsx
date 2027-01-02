import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useClock } from '../context/LiveContext';
import { isLive, span } from '../live';
import { dayMon, fmtDate, fmtTime, fmtMoney } from '../utils';
import { cardArt } from '../village/cardArt';
import { orDrawn } from '../lib/photo';
import Icon from './Icon';
import '../styles/cards.css';

const LABELS = {
  workshop: { tab: 'workshops', by: 'With', details: 'Workshop details', seat: 'seat', tint: '#14a89a' },
  pronite: { tab: 'pronites', by: 'Featuring', details: 'About this night', seat: 'pass', seats: 'passes', tint: '#a144e8' },
};

/** A workshop or pronite (see SessionList). */
export default function WorkshopCard({ kind = 'workshop', workshop, current, open = true, onRegister, checking }) {
  const { isAdmin } = useAuth();
  const { now } = useClock();
  const { id, title, startTime, endTime, speaker, description, venue, seatsLeft, fee, imageUrl } = workshop;
  const { d, m } = dayMon(startTime);
  const soldOut = seatsLeft <= 0;
  const label = LABELS[kind];
  const building = `/village/${label.tab}.webp`, art = kind === 'workshop' ? cardArt(title, building) : building;

  return <article className="card" style={{ '--tint': label.tint }}>
    {isAdmin && <Link className="edit-pencil" to={`/admin?tab=${label.tab}&id=${encodeURIComponent(id)}`}
      aria-label={`Edit ${kind} and cover image for ${title}`}>✎</Link>}
    <div className="card-art" data-photo={!!imageUrl}>
      <img key={imageUrl} src={imageUrl || art} alt="" loading="lazy" decoding="async"
        onError={orDrawn(imageUrl && art)} />
      {startTime && <time className="card-date" dateTime={startTime} aria-label={fmtDate(startTime)}><b>{d}</b>{m}</time>}
      <span className="card-tag">{soldOut ? 'Sold out' : `${seatsLeft} ${seatsLeft === 1 ? label.seat : label.seats || `${label.seat}s`} left`}</span>
      {isLive(span(workshop), now) && <span className="live-tag">Live now</span>}
    </div>
    <div className="card-info">
    <h3 className="card-name">{title}</h3>
    <div className="card-body">
      {speaker && <p><Icon name="user" size={16} />{label.by} {speaker}</p>}
      {startTime && <p><Icon name="clock" size={16} />{fmtTime(startTime)}{endTime && ` – ${fmtTime(endTime)}`}</p>}
      {venue && <p><Icon name="pin" size={16} />{venue} · <Link to={`/map?venue=${encodeURIComponent(venue)}`}>Map</Link></p>}
      {description && <details><summary>{label.details}</summary><p>{description}</p></details>}
    </div>
    <div className="card-actions">
      <span className="card-price"><Icon name="coin" size={24} />{fee ? fmtMoney(fee) : 'Free'}</span>
      {current ? <Link className="btn btn-gold" to="/qrs">{current.status === 'approved' ? 'Registered: check in' : 'Awaiting approval'}</Link>
        : !open ? <button className="btn" disabled>Opening soon</button>
        : soldOut ? <button className="btn" disabled>Full</button>
        : workshop.registrationUrl ? <a className="btn" href={workshop.registrationUrl}>Register</a>
        : <button type="button" className="btn" onClick={onRegister} disabled={checking}>Register</button>}
    </div>
    </div>
  </article>;
}
