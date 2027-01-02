import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useSound } from '../context/SoundContext';
import { destinationModules } from '../destinationModules';
import { festName } from '../utils';
import { accessibleDestinations } from './destinations';
import { Chapter } from '../components/Story';
import Trail from './Trail';
import VillageHud from './VillageHud';
import VillageStage from './VillageStage';

const About = lazy(destinationModules['/about']);
// How long the controls take to arrive after the opening flight.
const LANDING_MS = 2600;

/** The home page: the village, then the trail through every place on it, then all about the fest. */
export default function Village({ staticView = false }) {
  const { user, isAdmin, loading } = useAuth();
  const places = useMemo(() => accessibleDestinations(user, isAdmin), [user, isAdmin]);
  // The set of buildings depends on who is signed in, so wait for that before raising them.
  const waiting = loading && !staticView;
  // What is playing over the village: the opening flight, the tour, or nothing. See VillageStage.
  const [scene, setScene] = useState(null);
  // The opening film brings its own music.
  const { film } = useSound();
  useEffect(() => { film(scene === 'wait' || scene === 'fly'); }, [scene, film]);
  useEffect(() => () => film(false), [film]);
  useEffect(() => { if (scene !== 'land') return; const timer = setTimeout(() => setScene(null), LANDING_MS); return () => clearTimeout(timer); }, [scene]);
  const tour = useCallback(() => { window.scrollTo({ top: 0 }); setScene('tour'); }, []);
  // A link to /?tour starts the tour by itself, which suits a big screen at a stall.
  const [search] = useSearchParams(), asked = search.has('tour');
  useEffect(() => {
    if (staticView || !asked) return;
    const start = () => { if (document.getElementById('loading-screen')?.open) document.getElementById('loading-screen').addEventListener('close', () => setScene('tour'), { once: true }); else setScene('tour'); };
    window.addEventListener('village-settled', start, { once: true });
    return () => window.removeEventListener('village-settled', start);
  }, [asked, staticView]);

  return <div className="village">
    <section className="village-hero" aria-labelledby="village-title" data-scene={scene === 'lit' ? 'tour' : scene || undefined}>
      <VillageStage key={waiting ? 'waiting' : isAdmin ? 'admin' : 'visitor'} places={places} staticView={staticView || waiting} scene={scene} onScene={setScene} />
      <VillageHud staticView={staticView} hidden={scene && scene !== 'land'} onTour={tour} />
    </section>
    <Trail places={places} />
    <section className="festival" id="festival" aria-label="About the fest">
      {staticView ? <a href="/about">About {festName()} at IIT Mandi</a> :
        <><div className="page chapter-home"><Chapter id="home" /></div><Suspense fallback={<p className="page" role="status">Loading festival information…</p>}><About /></Suspense></>}
    </section>
  </div>;
}
