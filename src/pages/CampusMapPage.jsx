import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import api from '../api';
import DestinationPage from '../components/DestinationPage';
import CampusMap from '../components/CampusMap';
import ErrorState from '../components/ErrorState';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import useAsync from '../hooks/useAsync';
import { KIND_LABELS, fmtDate, fmtTime } from '../utils';
import { byStart, directionsUrl, findPlace, scheduleItems } from '../lib/places';

const when = item => item.startTime ? `${fmtDate(item.startTime)} · ${fmtTime(item.startTime)}${item.endTime ? ` – ${fmtTime(item.endTime)}` : ''}` : '';

async function loadAll() {
  const [places, events, workshops, pronites, mess] = await Promise.all([
    api.getPlaces(), api.getEvents(), api.getWorkshops(), api.getPronites(), api.getMessOptions(),
  ]);
  return { places, items: scheduleItems({ events, workshops, pronites, mess }) };
}

/** One stop on the viewer's schedule, or one session at a place. */
function Stop({ item, place, status, onShow, atPlace = false }) {
  return <li className="map-stop">
    <div>
      <p className="map-stop-kind">{KIND_LABELS[item.kind] || item.kind}{status && <> <StatusBadge status={status} /></>}</p>
      <strong>{item.link ? <Link to={item.link}>{item.name}</Link> : item.name}</strong>
      {when(item) && <small>{when(item)} IST</small>}
      {!atPlace && <small>{place ? place.name : item.venue ? `${item.venue} (not on the map yet)` : 'Venue to be announced'}</small>}
    </div>
    {place && !atPlace && <div className="map-stop-actions">
      <button type="button" className="link-btn" onClick={() => onShow(place.id)}>Show</button>
      <a className="link-btn" href={directionsUrl(place)} target="_blank" rel="noopener">Directions</a>
    </div>}
  </li>;
}

export default function CampusMapPage() {
  const { user } = useAuth();
  const data = useAsync(loadAll, []);
  const mine = useAsync(() => user ? api.myCheckIns() : Promise.resolve(null), [user]);
  const [params, setParams] = useSearchParams();
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const [me, setMe] = useState(null);
  const [locating, setLocating] = useState('');
  const watch = useRef(null);
  const mapRef = useRef(null);

  const places = useMemo(() => data.data?.places || [], [data.data]);
  const items = useMemo(() => (data.data?.items || []).map(item => ({ ...item, place: findPlace(item.venue, places) })), [data.data, places]);

  // The viewer's registrations, joined to the schedule so each has a time and a place.
  const myStops = useMemo(() => {
    if (!mine.data) return [];
    return mine.data.items.flatMap(r => {
      const key = r.kind === 'mess' ? `mess:${r.messOption}` : `${r.kind}:${r.targetId}`;
      const item = items.find(i => i.key === key);
      return item ? [{ ...item, status: r.status }] : [];
    }).sort(byStart);
  }, [mine.data, items]);
  const highlight = useMemo(() => new Set(myStops.map(s => s.place?.id).filter(Boolean)), [myStops]);

  // Deep links: /map?place=<id> or /map?venue=<venue text>.
  useEffect(() => {
    if (!places.length) return;
    const id = params.get('place'), venue = params.get('venue');
    const target = id ? places.find(p => p.id === id) : venue ? findPlace(venue, places) : null;
    if (target) setSelected(target.id);
  }, [places, params]);

  useEffect(() => () => { if (watch.current != null) navigator.geolocation?.clearWatch(watch.current); }, []);

  const show = id => {
    setSelected(id);
    setParams({ place: id }, { replace: true });
    mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const locate = () => {
    if (!window.isSecureContext) { setLocating('Your location only works on the HTTPS site. Use the map and the Directions links instead.'); return; }
    if (!navigator.geolocation) { setLocating('This browser cannot share your location.'); return; }
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
    setLocating('Finding you…');
    watch.current = navigator.geolocation.watchPosition(
      pos => { setMe({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }); setLocating(''); },
      err => setLocating(err.code === 1 ? 'Location permission was denied.' : 'Could not find your location.'),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 },
    );
  };

  const place = places.find(p => p.id === selected);
  const here = place ? items.filter(i => i.place?.id === place.id).sort(byStart) : [];
  const q = query.trim().toLowerCase();
  const listed = places.filter(p => !q || [p.name, p.category, p.description, ...p.aliases].some(v => v.toLowerCase().includes(q)));

  return (
    <DestinationPage world="map">
      {data.error ? <ErrorState message={data.error.message} onRetry={data.reload} />
        : !data.data ? <div className="skeleton" aria-label="Loading map" style={{ height: 360 }} />
        : <div className="map-layout">
          <div className="panel map-frame" ref={mapRef}>
            <CampusMap places={places} highlight={highlight} selectedId={selected} onSelect={show} me={me} />
            <div className="map-tools">
              <button type="button" className="btn" onClick={locate}>Show my location</button>
              {highlight.size > 0 && <span className="map-legend"><i className="mine" /> Your venues</span>}
            </div>
            {locating && <p className="muted" role="status">{locating}</p>}
            {places.length === 0 && <p className="muted">The organisers have not added campus places yet.</p>}
          </div>

          <aside className="map-side">
            {place && <section className="panel map-place" aria-live="polite">
              <p className="map-stop-kind">{place.category || 'Place'}</p>
              <h2>{place.name}</h2>
              {place.description && <p>{place.description}</p>}
              <a className="btn" href={directionsUrl(place)} target="_blank" rel="noopener">Walking directions</a>
              {here.length > 0 && <><h3>Happening here</h3><ul className="map-stops">{here.map(i => <Stop key={i.key} item={i} place={place} onShow={show} atPlace />)}</ul></>}
            </section>}

            <section className="panel">
              <h2>Your schedule</h2>
              {!user ? <p className="muted"><Link to="/auth" state={{ from: '/map' }}>Sign in</Link> to see where your registered events are.</p>
                : mine.error ? <ErrorState message={mine.error.message} onRetry={mine.reload} />
                : !mine.data ? <div className="skeleton" style={{ height: 80 }} />
                : myStops.length === 0 ? <p className="muted">You have not registered for anything with a venue yet. <Link to="/events">Browse events</Link></p>
                : <ul className="map-stops">{myStops.map(s => <Stop key={s.key} item={s} place={s.place} status={s.status} onShow={show} />)}</ul>}
            </section>

            {places.length > 0 && <section className="panel">
              <h2>All places</h2>
              <label className="map-search">Search <input type="search" value={query} placeholder="Building, hall, mess…" onChange={e => setQuery(e.target.value)} /></label>
              <ul className="map-places">
                {listed.map(p => <li key={p.id}>
                  <button type="button" className={`map-place-btn${p.id === selected ? ' on' : ''}`} onClick={() => show(p.id)}>
                    <b>{p.name}</b>{p.category && <small>{p.category}</small>}{highlight.has(p.id) && <small className="mine">Your venue</small>}
                  </button>
                </li>)}
                {listed.length === 0 && <li className="muted">No place matches.</li>}
              </ul>
            </section>}
          </aside>
        </div>}
    </DestinationPage>
  );
}
