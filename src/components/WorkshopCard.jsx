import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { dayMon, fmtDate, fmtTime, fmtMoney } from '../utils';

export default function WorkshopCard({ workshop }) {
  const { isAdmin } = useAuth();
  const { id, title, startTime, endTime, speaker, description, venue, seatsLeft, fee, imageUrl } = workshop;
  const { d, m } = dayMon(startTime);
  const soldOut = seatsLeft <= 0;

  return <article className="workshop-poster">
    <div className="workshop-cover">
      {imageUrl && <img key={imageUrl} src={imageUrl} alt="" loading="lazy" decoding="async"
        onError={event => { event.currentTarget.hidden = true; }} />}
      {startTime && <time className="workshop-date" dateTime={startTime} aria-label={fmtDate(startTime)}>
        <b>{d}</b>{m}
      </time>}
      {isAdmin && <Link className="workshop-edit" to={`/admin?tab=workshops&id=${encodeURIComponent(id)}`}
        aria-label={`Edit workshop and cover image for ${title}`}>{imageUrl ? 'Edit image' : 'Add image'}</Link>}
    </div>
    <div className="workshop-copy">
      <h3>{title}</h3>
      {speaker && <p>With <strong>{speaker}</strong></p>}
      {startTime && <p className="workshop-time">{fmtTime(startTime)}{endTime && ` – ${fmtTime(endTime)}`} IST</p>}
      {venue && <p>{venue}</p>}
      {description && <details><summary>Workshop details</summary><p>{description}</p></details>}
    </div>
    <footer className="workshop-booking">
      <div><b>{fee ? fmtMoney(fee) : 'Free'}</b><span>{soldOut ? 'Sold out' : `${seatsLeft} ${seatsLeft === 1 ? 'seat' : 'seats'} left`}</span></div>
      {!soldOut && workshop.registrationUrl ? <a className="btn-slash" href={workshop.registrationUrl}>Register</a> : <button disabled>{soldOut ? "Full" : "Link coming soon"}</button>}
    </footer>
  </article>;
}
