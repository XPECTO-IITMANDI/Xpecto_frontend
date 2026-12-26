import campusPhoto from '../assets/iit-mandi-campus.jpg';
import ContactCards from '../components/ContactCards';
import { useEffect, useState, useCallback } from 'react';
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
import { fmtDate, istDayCount } from '../utils';

const festDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
});

function festivalDates(start, end) {
  if (!start) return '';
  const first = new Date(start), last = new Date(end);
  if (!end || !(last >= first) || !festDate.formatRange) return [fmtDate(start), fmtDate(end)].filter(Boolean).join(' – ');
  return festDate.formatRange(first, last);
}

/** The festival's story, shown under the village on the home page. */
export default function About() {
  const { isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(() => {
    setError(null);
    setData(null);
    Promise.all([api.getFest(), api.getEvents(), api.getWorkshops(), api.getNotices()])
      .then(([fest, events, workshops, notices]) => {
        if (!fest) { setError('Festival information has not been published yet.'); return; }
        setData({ fest, events, workshops, notices });
      })
      .catch(e => setError(e.message));
  }, []);
  useEffect(load, [load]);

  if (error) return <div className="page"><h2 className="section-title">About the fest</h2><ErrorState message={error} onRetry={load} /></div>;
  if (!data) return <div className="page" aria-busy="true">
    <div className="skeleton" style={{ height: 320 }} />
    <div className="skeleton" style={{ height: 160, marginTop: 16 }} />
  </div>;

  const { fest, events, workshops, notices } = data;
  const stats = [
    { art: 'events', n: events.length, label: 'Events' },
    { art: 'workshops', n: workshops.length, label: 'Workshops' },
    { art: 'sponsors', n: events.reduce((sum, e) => sum + (e.prizePool || 0), 0), label: 'In prizes', prefix: '₹' },
    { art: 'accommodations', n: istDayCount(fest.startDate, fest.endDate), label: 'Days' },
  ];

  return <div className="page">
    <div className="about-top">
      <article className="panel about-story">
        <img className="about-photo" src={fest.heroImageUrl || campusPhoto} width="984" height="465" loading="lazy" decoding="async" alt="Aerial view of IIT Mandi’s campus in the mountains" />
        <h2>About the fest</h2>
        <div className="prose" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(fest.aboutHtml || '') }} />
        {isAdmin && <Link className="btn btn-blue btn-small" to="/admin?tab=fest">Edit fest info</Link>}
      </article>
      <aside className="about-side">
        <section className="panel about-dates" aria-label="Festival schedule">
          <h2>Festival dates</h2>
          <p className="about-when">{festivalDates(fest.startDate, fest.endDate) || 'To be announced'}</p>
          {fest.venue && <p className="about-where"><Icon name="pin" size={18} />{fest.venue}</p>}
          {fest.startDate && <Countdown to={fest.startDate} />}
          <Link className="btn btn-gold" to="/events">Browse events</Link>
        </section>
        {notices.length > 0 && <section className="panel notice-board" aria-labelledby="notices-title">
          <h2 id="notices-title">Notice board</h2>
          <ul>{notices.map(notice => <li key={notice.id} data-important={notice.priority >= 2 || undefined}>
            <h3>{notice.title}</h3>
            <p>{notice.message}</p>
            {notice.link && <a href={notice.link} target="_blank" rel="noreferrer">Open link</a>}
          </li>)}</ul>
        </section>}
      </aside>
    </div>

    <dl className="stat-row">{stats.map(({ art, n, label, prefix }) => <div key={label}>
      <img src={`/village/${art}.webp`} alt="" width="72" height="72" loading="lazy" />
      <dt>{label}</dt><dd><CountUp to={n} prefix={prefix} /></dd>
    </div>)}</dl>

    <h2 className="section-title">Event highlights</h2>
    {events.length === 0 ? <p>No events announced yet. Check back soon.</p>
      : <div className="card-grid">{events.slice(0, 3).map(event => <EventCard key={event.id} event={event} />)}</div>}

    <ContactCards fest={fest} />
    {(fest.mapUrl || fest.mapEmbedUrl) && <section aria-labelledby="campus-map-heading">
      <h2 id="campus-map-heading" className="section-title">Explore the campus</h2>
      {fest.mapEmbedUrl && <iframe className="about-map" title="Campus map" src={fest.mapEmbedUrl} loading="lazy" />}
      {fest.mapUrl && <a href={fest.mapUrl} target="_blank" rel="noreferrer">Open the full campus map ↗</a>}
    </section>}
  </div>;
}
