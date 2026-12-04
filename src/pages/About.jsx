import campusPhoto from '../assets/iit-mandi-campus.jpg';
import ContactCards from '../components/ContactCards';
import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router';
import '../styles/festival-story.css';
import DOMPurify from 'dompurify';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import Countdown from '../components/Countdown';
import CountUp from '../components/CountUp';
import GlitchText from '../components/GlitchText';
import ErrorState from '../components/ErrorState';
import { fmtDate, fmtMoney, istDayCount } from '../utils';

// Simple outline icons for the highlight list
const PATHS = {
  robot: 'M7 7h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3zM12 7V4M9 12.5h.01M15 12.5h.01M9 16h6M2 12v3M22 12v3',
  flag: 'M5 22V3M5 4h14l-3 4.5L19 13H5',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
};
const Icon = ({ name }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);
const iconFor = e => {
  const t = `${e.name} ${e.category}`.toLowerCase();
  return /race|speed/.test(t) ? 'flag' : /robo/.test(t) ? 'robot' : /code|soft|hack|program|\bai\b/.test(t) ? 'code' : 'star';
};

const festDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
});

function festivalDates(start, end) {
  if (!start) return '';
  const first = new Date(start), last = new Date(end);
  if (!end || !(last >= first) || !festDate.formatRange) return [fmtDate(start), fmtDate(end)].filter(Boolean).join(' – ');
  return festDate.formatRange(first, last);
}

function CampusFrame({ children, imageUrl }) {
  return <div className="campus-frame">
    <div className="campus-frame-inner">
      <div className="campus-banner">
        <img src={imageUrl || campusPhoto} width="984" height="465" loading="lazy" decoding="async" alt="Aerial view of IIT Mandi’s campus in the mountains" />
        <div className="campus-title"><span>IIT Mandi</span><h2>About the fest</h2></div>
      </div>
      {children}
    </div>
  </div>;
}

export default function About({ embedded = false }) {
  const { isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(() => {
    setError(null);
    setData(null);
    Promise.all([
      api.getFest(),
      api.getEvents(),
      api.getWorkshops(),
      api.getNotices(),
    ])
      .then(([fest, events, workshops, notices]) => {
        if (!fest) { setError('Festival information has not been published yet.'); return; }
        setData({ fest, events, workshops, notices });
      })
      .catch(e => setError(e.message));
  }, []);

  useEffect(load, [load]);

  if (error && embedded) {
    return <article className="star-about-offline festival-story-offline">
      <CampusFrame><div className="campus-offline-copy">

      <p role="status">Live festival notices, dates, and highlights are unavailable. <button type="button" onClick={load}>Try again</button></p>
      </div></CampusFrame>
    </article>;
  }
  if (error) {
    return (
      <section className="page st-page-enter">
        <ErrorState message={error} onRetry={load} />
      </section>
    );
  }

  if (!data) {
    return (
      <section className="page st-page-enter" aria-busy="true">
        <div className="skeleton" style={{ height: 320 }} />
        <div className="skeleton" style={{ height: 90, marginTop: 16 }} />
        <div className="skeleton" style={{ height: 160, marginTop: 16 }} />
      </section>
    );
  }

  const { fest, events, workshops, notices } = data;
  const days = istDayCount(fest.startDate, fest.endDate);
  const ticker = [...events.map(e => e.name), ...workshops.map(w => w.title)];
  const stats = [
    { n: events.length, l: 'Events' },
    { n: workshops.length, l: 'Workshops' },
    { n: events.reduce((s, e) => s + (e.prizePool || 0), 0), l: 'In prizes', prefix: '₹' },
    { n: days, l: 'Days' }
  ];

  const noticeBoard = (notices || []).length > 0 && (
        <aside className="notice-board" aria-label="XPECTO notices">
            <div className="notice-board-header">
              <span className="notice-board-light" />
              <h2>NOTICE BOARD</h2>
              <span className="notice-board-light" />
            </div>
            <div className="notice-board-list">
              {(notices || []).map(notice => (
                <article className={`notice-pin ${notice.priority >= 2 ? 'notice-important' : ''}`} key={notice.id}>
                  <span className="notice-pin-dot" />
                  <div>
                    <h3>{notice.title}</h3>
                    <p>{notice.message}</p>
                    {notice.link && <a href={notice.link} target="_blank" rel="noreferrer">Open link</a>}
                  </div>
                </article>
              ))}
            </div>
        </aside>
        );

  return (
    <section className={embedded ? "festival-story" : "page about st-page-enter"}>
      {embedded ? <>
        <CampusFrame imageUrl={fest.heroImageUrl}>
          <div className="campus-summary">
            <div className="festival-story-description" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(fest.aboutHtml || '') }} />
            {isAdmin && <Link className="festival-edit" to="/admin?tab=fest">Edit fest info</Link>}
          </div>
        </CampusFrame>
        <div className="festival-followup">
          <aside className="festival-schedule" aria-label="Festival schedule">
            <div className="festival-date-block">
              <h3>Festival dates</h3>
              <p className="festival-dates">{festivalDates(fest.startDate, fest.endDate) || 'To be announced'}</p>
              {fest.venue && <p className="festival-location">{fest.venue}</p>}
            </div>
            {fest.startDate && <Countdown to={fest.startDate} className="festival-clock"/>}
          </aside>
          <Link className="festival-event-link" to="/events">Browse events <span aria-hidden="true">→</span></Link>
        </div>
        {noticeBoard}
      </> :
      <header className="st-hero">
        {isAdmin && <Link to="/admin?tab=fest" className="edit-pencil" aria-label="Edit fest info">✎</Link>}

        {noticeBoard}

        {/* Main Title - Matches Intro Arrival */}
        <h2 className="st-hero-title">
          <GlitchText text={fest.name || "XPECTO"} tag="span" />
        </h2>

        {/* Subtitle with wide tracking */}
        <p className="st-hero-sub">{fest.tagline}</p>

        {/* High-Tech Telemetry HUD Coordinates */}
        <div className="st-hero-badge">
          <span>[ MISSION ACTIVE // {fmtDate(fest.startDate)}{fest.endDate && ` - ${fmtDate(fest.endDate)}`} · {fest.venue || 'COORDINATES TBD'} ]</span>
        </div>

        {/* Cyber Neon Countdown Timer */}
        <div className="st-countdown-wrapper">
          <Countdown to={fest.startDate} />
        </div>

        {/* Sleek Sci-Fi Button */}
        <Link to="/events" className="st-btn-cyber">
          <span>LAUNCH MISSION // BROWSE EVENTS</span>
        </Link>

        {/* Sleek Scroll Indicator */}
        <a href="#fest-stats" className="st-scroll-cue" aria-label="Scroll down to explore">
          <span>DESCEND TO SURFACE</span>
          <i />
        </a>
      </header>}

      {/* Cyber Ticker */}
      {!embedded && ticker.length > 0 && (
        <div className="ticker st-ticker" aria-hidden="true">
          <div className="ticker-track">
            {[...ticker, ...ticker, ...ticker, ...ticker].map((t, i) => (
              <span key={i}>{t}</span>
            ))}
          </div>
        </div>
      )}

      {/* About Description */}
      {!embedded && <section className="about-split st-about-split">
        <h2 className="st-section-heading">
          <GlitchText text="ABOUT THE FEST" tag="span" />
        </h2>
        <div className="about-text st-about-text" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(fest.aboutHtml || '') }} />
      </section>}

      {/* Event Highlights */}
      <div className={embedded ? "festival-highlights" : undefined} style={embedded ? undefined : { marginTop: '3.5rem' }}>
        <h2 className={embedded ? "st-section-heading about-display-heading event-highlights-heading" : "st-section-heading"}>
          {embedded ? <>Event <em>highlights</em></> : <GlitchText text="KEY HIGHLIGHTS" tag="span" />}
        </h2>
        {events.length === 0 ? (
          <p style={{ textAlign: 'center', opacity: 0.6 }}>No events announced yet. Check back soon.</p>
        ) : (
          <div className={embedded ? "festival-highlight-grid" : "hl-list st-hl-list"}>
            {events.slice(0, 3).map(e => (
              <Link key={e.id} to={`/events/${e.id}`} className={embedded ? "festival-highlight" : "hl-item tilt-card st-card"}>
                <span className={embedded ? "festival-highlight-icon" : "hl-icon"}><Icon name={iconFor(e)} /></span>
                <span className={embedded ? "festival-highlight-heading" : "hl-head"}>
                  <h3>{e.name}</h3>
                  <span className={embedded ? "festival-highlight-category" : "hl-cat"}>{e.category}</span>
                </span>
                {Number(e.prizePool) > 0 && <span className={embedded ? "festival-highlight-prize" : "hl-prize"}>
                  <Icon name="trophy" />
                  <em>Prize pool</em>
                  <b>{fmtMoney(e.prizePool)}</b>
                </span>}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Stats Counter */}
      <div className={embedded ? "festival-stats" : "stats st-stats"} id="fest-stats">
        {stats.map(s => (
          <div key={s.l} className={embedded ? "festival-stat" : "stat st-stat-card"}>
            <b><CountUp to={s.n} prefix={s.prefix} /></b>
            <span>{s.l}</span>
          </div>
        ))}
      </div>

      {/* Contact Line */}
      <ContactCards fest={fest} />
      {(fest.mapUrl || fest.mapEmbedUrl) && <section aria-labelledby="campus-map-heading" style={{marginBlock:"3rem"}}>
        <h2 id="campus-map-heading" className="st-section-heading about-display-heading destination-style-heading">
          Explore the IIT Mandi <em>map</em>
        </h2>
        {fest.mapEmbedUrl && <iframe title="Campus map" src={fest.mapEmbedUrl} loading="lazy"
          style={{display:"block",width:"100%",height:"clamp(300px, 55vh, 560px)",border:0,marginBlock:"1rem"}} />}
        {fest.mapUrl && <a href={fest.mapUrl} target="_blank" rel="noreferrer">Open the full campus map ↗</a>}
      </section>}
    </section>
  );
}
