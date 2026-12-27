import { Link } from 'react-router';
import { fmtDay, fmtTime, istDay } from '../utils';
import '../styles/programme.css';

const MOST = 6;
const KINDS = { event: 'Event', workshop: 'Workshop', pronite: 'Pronite' };

/** Everything with a start time, day by day. Days outside the fest, such as online rounds, have no number. */
export default function Programme({ fest, events, workshops, pronites }) {
  const items = [
    ...events.map(e => ({ kind: 'event', id: e.id, name: e.name, venue: e.venue, start: e.startTime, to: `/events/${e.id}` })),
    ...workshops.map(w => ({ kind: 'workshop', id: w.id, name: w.title, venue: w.venue, start: w.startTime, to: '/workshops' })),
    ...pronites.map(p => ({ kind: 'pronite', id: p.id, name: p.title, venue: p.venue, start: p.startTime, to: '/pronites' })),
  ].filter(item => item.start).sort((a, b) => new Date(a.start) - new Date(b.start));
  if (!items.length) return null;

  const days = new Map();
  for (const item of items) { const day = istDay(item.start); days.set(day, [...(days.get(day) || []), item]); }
  const first = istDay(fest.startDate), last = istDay(fest.endDate || fest.startDate);
  const number = day => first && day >= first && day <= last ? Math.round((Date.parse(day) - Date.parse(first)) / 864e5) + 1 : null;

  return <section aria-labelledby="programme-title">
    <h2 id="programme-title" className="section-title">Day by day</h2>
    <div className="programme">{[...days].map(([day, list]) => {
      const kinds = ['event', 'workshop', 'pronite'].filter(kind => list.some(item => item.kind === kind));
      return <section key={day} className="programme-day" aria-labelledby={`day-${day}`}>
        <h3 id={`day-${day}`}>{number(day) && <b>Day {number(day)}</b>}<time dateTime={day}>{fmtDay(day)}</time></h3>
        <ol>{list.slice(0, MOST).map(item => <li key={item.kind + item.id} data-kind={item.kind}>
          <time dateTime={item.start}>{fmtTime(item.start)}</time>
          <div><Link to={item.to}>{item.name}</Link><small>{[KINDS[item.kind], item.venue].filter(Boolean).join(' · ')}</small></div>
        </li>)}</ol>
        {list.length > MOST && <p className="programme-more">{list.length - MOST} more: {kinds.map((kind, i) => <span key={kind}>{i > 0 && ', '}
          <Link to={kind === 'event' ? `/events?day=${day}` : `/${kind}s`}>{KINDS[kind].toLowerCase()}s</Link></span>)}</p>}
      </section>;
    })}</div>
  </section>;
}
