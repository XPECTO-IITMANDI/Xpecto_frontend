import { Link } from 'react-router';
import { Medal } from '../components/Medals';
import { useLive } from '../context/LiveContext';
import { champions, isLive, withResults } from '../live';
import { fmtDay, fmtTime, istDay } from '../utils';

const DAY = 864e5;

/** What is on right now, what is next and who just won. It appears a day before the first session. */
export default function LiveBoard() {
  const { now, items, news, events } = useLive();
  const live = items.filter(item => isLive(item, now)).sort((a, b) => b.from - a.from);
  const next = items.find(item => item.from > now), soon = next && next.from - now < DAY;
  const over = items.length > 0 && !live.length && !next && withResults(events).length > 0;
  if (!news && !live.length && !soon && !over) return null;

  // The weekday helps when it is not today.
  const at = time => (istDay(time) === istDay(now) ? '' : fmtDay(istDay(time)).split(',')[0] + ' ') + fmtTime(time);
  const winner = news && champions(news);
  return <section className="live-board" aria-labelledby="live-title">
    <div className="live-head">
      <h2 id="live-title" data-on={live.length > 0 || undefined}>{live.length ? 'Live now' : soon ? 'Coming up' : 'Results'}</h2>
      {live.length > 1 && <a href="#programme">All {live.length}</a>}
    </div>
    <ul>
      {news && <li className="live-news" role="status"><Medal place={winner ? 1 : news.winners[0].place} />
        <div><Link to={`/events/${news.id}`}>{winner || news.winners[0].name}</Link><small>{winner ? `won ${news.name}` : `${news.name} results`}</small></div></li>}
      {live.slice(0, 2).map((item, i) => <li key={item.kind + item.id} className={i ? 'live-second' : undefined}>
        <div><Link to={item.to}>{item.name}</Link><small>{[item.venue, `until ${at(item.till)}`].filter(Boolean).join(' · ')}</small></div></li>)}
      {soon && <li className={live.length ? 'live-next' : undefined}><div><Link to={next.to}>{next.name}</Link><small>{[`${live.length ? 'Next, ' : ''}${at(next.from)}`, next.venue].filter(Boolean).join(' · ')}</small></div></li>}
      {over && <li><div><Link to="/results">See who won</Link><small>Medal table and every winner</small></div></li>}
    </ul>
  </section>;
}
