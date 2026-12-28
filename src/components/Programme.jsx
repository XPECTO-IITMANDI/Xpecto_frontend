import { Link } from 'react-router';
import { useClock } from '../context/LiveContext';
import { isLive } from '../live';
import { fmtDay, fmtTime, istDay } from '../utils';
import '../styles/live.css';
import '../styles/programme.css';

const MOST = 6;
const KINDS = { event: 'Event', workshop: 'Workshop', pronite: 'Pronite' };

/** Everything with a start time, day by day (`items` comes from schedule() in live.js). Days outside the fest, such as online rounds, have no number. */
export default function Programme({ fest, items }) {
  const { now } = useClock();
  if (!items.length) return null;
  const days = new Map();
  for (const item of items) { const day = istDay(item.start); days.set(day, [...(days.get(day) || []), item]); }
  const first = istDay(fest.startDate), last = istDay(fest.endDate || fest.startDate), today = istDay(now);
  const number = day => first && day >= first && day <= last ? Math.round((Date.parse(day) - Date.parse(first)) / 864e5) + 1 : null;

  return <section id="programme" aria-labelledby="programme-title">
    <h2 id="programme-title" className="section-title">Day by day</h2>
    <div className="programme">{[...days].map(([day, list]) => {
      const kinds = ['event', 'workshop', 'pronite'].filter(kind => list.some(item => item.kind === kind));
      // Today starts with what is on now. What has finished moves to the end.
      const order = day === today ? [...list.filter(item => now < item.till), ...list.filter(item => now >= item.till)] : list;
      return <section key={day} className="programme-day" data-today={day === today || undefined} aria-labelledby={`day-${day}`}>
        <h3 id={`day-${day}`}>{number(day) && <b>Day {number(day)}</b>}<time dateTime={day}>{day === today ? 'Today' : fmtDay(day)}</time></h3>
        <ol>{order.slice(0, MOST).map(item => {
          const live = isLive(item, now), over = now >= item.till;
          return <li key={item.kind + item.id} data-kind={item.kind} data-over={over || undefined}>
            <time dateTime={item.start}>{fmtTime(item.start)}</time>
            <div>{live && <b className="live-tag">Live now</b>}<Link to={item.to}>{item.name}</Link>
              <small>{item.champions ? `Won by ${item.champions}` : [KINDS[item.kind], item.venue, over && 'finished'].filter(Boolean).join(' · ')}</small></div>
          </li>;
        })}</ol>
        {list.length > MOST && <p className="programme-more">{list.length - MOST} more: {kinds.map((kind, i) => <span key={kind}>{i > 0 && ', '}
          <Link to={kind === 'event' ? `/events?day=${day}` : `/${kind}s`}>{KINDS[kind].toLowerCase()}s</Link></span>)}</p>}
      </section>;
    })}</div>
  </section>;
}
