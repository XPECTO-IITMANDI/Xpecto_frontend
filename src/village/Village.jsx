import { lazy, Suspense, useMemo } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { destinationModules } from '../destinationModules';
import { festName } from '../utils';
import { accessibleDestinations } from './destinations';
import VillageHud from './VillageHud';
import VillageStage from './VillageStage';

const About = lazy(destinationModules['/about']);

/** The home page: the village, then the festival story, then every building as a card. */
export default function Village({ staticView = false }) {
  const { user, isAdmin, loading } = useAuth();
  const places = useMemo(() => accessibleDestinations(user, isAdmin), [user, isAdmin]);
  // The set of buildings depends on who is signed in, so wait for that before raising them.
  const waiting = loading && !staticView;

  return <div className="village">
    <section className="village-hero" aria-labelledby="village-title">
      <VillageStage key={waiting ? 'waiting' : isAdmin ? 'admin' : 'visitor'} places={places} staticView={staticView || waiting} />
      <VillageHud staticView={staticView} />
    </section>
    <section className="festival" id="festival" aria-label="About the fest">
      {staticView ? <a href="/about">About {festName()} at IIT Mandi</a> :
        <Suspense fallback={<p className="page" role="status">Loading festival information…</p>}><About /></Suspense>}
    </section>
    <section className="page" id="places" aria-labelledby="places-title">
      <h2 id="places-title" className="section-title">Explore the village</h2>
      <ul className="place-grid">{places.map(place => <li key={place.id}>
        <Link className="place-card" to={place.path} style={{ '--tint': place.color }}>
          <img src={`/village/${place.id}.webp`} alt="" width="420" height="420" loading="lazy" decoding="async" />
          <span><b>{place.section}</b><small>{place.blurb}</small></span>
        </Link>
      </li>)}</ul>
    </section>
  </div>;
}
