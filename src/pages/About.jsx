import campusPhoto from '../assets/iit-mandi-campus.jpg';
import ContactCards from '../components/ContactCards';
import { Link } from 'react-router';
import '../styles/about.css';
import DOMPurify from 'dompurify';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import Countdown from '../components/Countdown';
import CountUp from '../components/CountUp';
import Icon from '../components/Icon';
import ErrorState from '../components/ErrorState';
import EventCard from '../components/EventCard';
import MedalTable from '../components/Medals';
import Programme from '../components/Programme';
import { useFestival } from '../context/FestivalContext';
import { useLive } from '../context/LiveContext';
import useAsync from '../hooks/useAsync';
import { medalTable } from '../live';
import { festivalDates, fmtDate, fmtTime, istDayCount } from '../utils';

/** The festival's story, shown under the village on the home page. */
export default function About() {
  const { isAdmin } = useAuth();
  const { data: fest, error: festError, loading, reload: reloadFest } = useFestival();
  const { events, workshops, pronites, items, error: liveError, reload } = useLive();
  const { data: notices, error: noticesError, reload: reloadNotices } = useAsync(api.getNotices);
  const error = festError?.message || liveError?.message || noticesError?.message || (!fest && !loading && 'Festival information has not been published yet.');
  const load = () => { reloadFest(); reload(); reloadNotices(); };

  if (error) return <div className="page"><h2 className="section-title">About the fest</h2><ErrorState message={error} onRetry={load} /></div>;
  if (!fest || !events || !notices) return <div className="page" aria-busy="true">
    <div className="skeleton" style={{ height: 320 }} />
    <div className="skeleton" style={{ height: 160, marginTop: 16 }} />
  </div>;

  const stats = [
    { art: 'events', n: events.length, label: 'Events' },
    { art: 'workshops', n: workshops.length, label: 'Workshops' },
    { art: 'sponsors', n: events.reduce((sum, e) => sum + (e.prizePool || 0), 0), label: 'In prizes', prefix: '₹' },
    { art: 'accommodations', n: fest.startDate ? istDayCount(fest.startDate, fest.endDate || fest.startDate) : 0, label: 'Days' },
  ].filter(stat => stat.n > 0);
  const highlights = [...events].sort((a, b) => b.prizePool - a.prizePool).slice(0, 3);

  return <div className="page">
    <div className="about-top">
      <article className="about-story">
        <h2>About the fest</h2>
        <div className="prose" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(fest.aboutHtml || '') }} />
        {stats.length > 0 && <dl className="stat-row">{stats.map(({ art, n, label, prefix }) => <div key={label}>
          <img src={`/village/small/${art}.webp`} alt="" width="84" height="84" loading="lazy" />
          <dt>{label}</dt><dd><CountUp to={n} prefix={prefix} /></dd>
        </div>)}</dl>}
        {isAdmin && <Link className="btn btn-blue btn-small" to="/admin?tab=fest">Edit fest info</Link>}
      </article>
      <aside className="about-side" aria-label="Festival dates">
        <img className="about-photo" src={fest.heroImageUrl || campusPhoto} width="984" height="465" loading="lazy" decoding="async" alt="Aerial view of IIT Mandi’s campus in the mountains" />
        <div className="panel about-dates">
          <p className="about-when">{festivalDates(fest.startDate, fest.endDate) || 'Dates to be announced'}</p>
          {fest.venue && <p className="about-where"><Icon name="pin" size={18} />{fest.venue}</p>}
          {fest.startDate && <Countdown to={fest.startDate} />}
        </div>
      </aside>
    </div>

    {notices.length > 0 && <section className="panel notice-board" aria-labelledby="notices-title">
      <h2 id="notices-title">Notice board</h2>
      <ul>{notices.map(notice => <li key={notice.id} data-important={notice.priority >= 2 || undefined}>
        <h3>{notice.title}</h3>
        <p>{notice.message}</p>
        {notice.link && <a href={notice.link} target="_blank" rel="noreferrer">Open link</a>}
      </li>)}</ul>
    </section>}

    {medalTable(events).length > 0 && <section aria-labelledby="medals-title">
      <div className="section-head">
        <h2 id="medals-title" className="section-title">Medal table</h2>
        <Link className="btn btn-gold" to="/results">See every winner</Link>
      </div>
      <MedalTable events={events} top={5} />
    </section>}

    <Programme fest={fest} items={items} />

    <section aria-labelledby="highlights-title">
      <div className="section-head">
        <h2 id="highlights-title" className="section-title">Event highlights</h2>
        {events.length > 3 && <Link className="btn btn-blue" to="/events">See all {events.length} events</Link>}
      </div>
      {events.length === 0 ? <p>No events announced yet. Check back soon.</p>
        : <div className="card-grid">{highlights.map(event => <EventCard key={event.id} event={event} />)}</div>}
    </section>

    {pronites.length > 0 && <section className="after-dark" aria-labelledby="after-dark-title">
      <img src="/village/scenes/night/pronites.webp" alt="" width="1500" height="540" loading="lazy" decoding="async" />
      <div>
        <h2 id="after-dark-title">Pronites</h2>
        <ul>{pronites.slice(0, 4).map(night => <li key={night.id}><b>{night.title}</b>{[night.speaker, night.startTime && `${fmtDate(night.startTime)}, ${fmtTime(night.startTime)}`].filter(Boolean).join(' · ')}</li>)}</ul>
        <Link className="btn btn-gold" to="/pronites">See the lineup</Link>
      </div>
    </section>}

    <ContactCards fest={fest} />
    {(fest.mapUrl || fest.mapEmbedUrl) && <section aria-labelledby="campus-map-heading">
      <h2 id="campus-map-heading" className="section-title">Explore the campus</h2>
      {fest.mapEmbedUrl && <iframe className="about-map" title="Campus map" src={fest.mapEmbedUrl} loading="lazy" />}
      {fest.mapUrl && <a className="btn btn-blue" href={fest.mapUrl} target="_blank" rel="noreferrer">Open the full campus map ↗</a>}
    </section>}
  </div>;
}
