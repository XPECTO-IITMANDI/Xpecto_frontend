import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { dayMon, fmtDate, fmtTime, fmtMoney } from '../utils';

const LABELS = {
  workshop: { tab: 'workshops', by: 'With', details: 'Workshop details', seat: 'seat' },
  pronite: { tab: 'pronites', by: 'Featuring', details: 'About this night', seat: 'pass', seats: 'passes' },
};

/** A workshop or pronite (see SessionList). */
export default function WorkshopCard({ kind = 'workshop', workshop, current, open = true, onRegister, checking }) {
  const { isAdmin } = useAuth();
  const { id, title, startTime, endTime, speaker, description, venue, seatsLeft, fee, imageUrl } = workshop;
  const { d, m } = dayMon(startTime);
  const soldOut = seatsLeft <= 0;
  const label = LABELS[kind];

  return <article className="workshop-poster">
    <div className="workshop-cover">
      {imageUrl && <img key={imageUrl} src={imageUrl} alt="" loading="lazy" decoding="async"
        onError={event => { event.currentTarget.hidden = true; }} />}
      {startTime && <time className="workshop-date" dateTime={startTime} aria-label={fmtDate(startTime)}>
        <b>{d}</b>{m}
      </time>}
      {isAdmin && <Link className="workshop-edit" to={`/admin?tab=${label.tab}&id=${encodeURIComponent(id)}`}
        aria-label={`Edit ${kind} and cover image for ${title}`}>{imageUrl ? 'Edit image' : 'Add image'}</Link>}
    </div>
    <div className="workshop-copy">
      <h3>{title}</h3>
      {speaker && <p>{label.by} <strong>{speaker}</strong></p>}
      {startTime && <p className="workshop-time">{fmtTime(startTime)}{endTime && ` – ${fmtTime(endTime)}`} IST</p>}
      {venue && <p>{venue} · <Link to={`/map?venue=${encodeURIComponent(venue)}`}>Map</Link></p>}
      {description && <details><summary>{label.details}</summary><p>{description}</p></details>}
    </div>
    <footer className="workshop-booking">
      <div><b>{fee ? fmtMoney(fee) : 'Free'}</b><span>{soldOut ? 'Sold out' : `${seatsLeft} ${seatsLeft === 1 ? label.seat : label.seats || `${label.seat}s`} left`}</span></div>
      {current ? <Link className="btn-slash" to="/qrs">{current.status === 'approved' ? 'Registered: check in' : 'Awaiting approval'}</Link>
        : !open ? <button disabled>Opening soon</button>
        : soldOut ? <button disabled>Full</button>
        : workshop.registrationUrl ? <a className="btn-slash" href={workshop.registrationUrl}>Register</a>
        : <button type="button" onClick={onRegister} disabled={checking}>Register</button>}
    </footer>
  </article>;
}
