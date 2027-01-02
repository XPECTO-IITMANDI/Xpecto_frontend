import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTravel } from '../context/CloudContext';
import { useClock } from '../context/LiveContext';
import { useMotion } from '../context/MotionContext';
import { useSky } from '../context/SkyContext';
import { useSound } from '../context/SoundContext';
import { useStory } from '../context/StoryContext';
import { chapters } from '../story';
import Finale from './Finale';
import Icon from '../components/Icon';
import SoundSwitch from '../components/SoundSwitch';
import { BUILDING, isLive } from '../live';
import Tour from './Tour';

// [second, how long, words]: the opening film's titles, at sea, among the dancers, at the dark lamp and up over the hall.
const CREDITS = [[.5, 2.9, 'IIT Mandi presents'], [3.8, 2.2, 'Every year, the valley gathers to build'], [6.4, 2.2, 'This year, its great lamp went dark'], [9, 2.9, `${chapters.length} sparks. One island. Light it again.`]];

/** Upright screens only see the middle of the poster, and get only that. As in index.html. */
const upright = () => typeof window !== 'undefined' && window.innerWidth < window.innerHeight * .6;

/** Lets the pictures behind the pages load. They wait until the village has all it needs. */
const unveil = () => { document.documentElement.dataset.valley = ''; };

/** The opening flight plays once per visit, and only behind the loading screen. */
function firstVisit() {
  if (!document.getElementById('loading-screen')?.open) return false;
  try { if (sessionStorage.getItem('flown')) return false; sessionStorage.setItem('flown', '1'); } catch { /* Storage is turned off. */ }
  return true;
}

/**
 * The 3D village. The poster shows until it is ready, and stays if WebGL is unavailable. `scene` is what is playing:
 * 'wait', 'fly' and 'land' for the opening flight, 'tour' for the tour, 'lit' for the lit lamp, or null.
 */
export default function VillageStage({ places, staticView, scene, onScene }) {
  const canvas = useRef(null), stage = useRef(null), labels = useRef(new Map());
  const [state, setState] = useState('loading');
  const { playing, sharp, light } = useMotion();
  const { night } = useSky();
  const { play } = useSound();
  const { found, kept, keep } = useStory();
  const { items, now, news } = useClock();
  // How many sessions are on in each building.
  const on = {};
  for (const item of items) if (isLive(item, now)) on[BUILDING[item.kind]] = (on[BUILDING[item.kind]] || 0) + 1;
  const lit = Object.keys(on).sort().join(' '), fresh = news && news.id + news.resultsAt;
  const travel = useTravel();

  const enter = useCallback(place => {
    stage.current?.enter(place.id);
    play(place.id);
    // The camera sets off before the clouds close.
    travel(place.path, 240).then(() => stage.current?.leave());
  }, [travel, play]);
  const latest = useRef({});
  latest.current = { places, playing, sharp, enter, night, play, onScene, kept, keep };
  useEffect(() => stage.current?.sky(night), [night]);
  useEffect(() => { if (state === 'ready') stage.current?.live(lit.split(' ')); }, [state, lit]);
  // Sparks found on other pages fly to the lamp. The last one lights it.
  const carried = found.filter(id => !kept.includes(id)).join(' ');
  useEffect(() => {
    if (!carried || staticView || state === 'loading') return;
    const light = found.length === chapters.length;
    if (state === 'ready') stage.current?.bring(carried.split(' '), found, light);
    else { latest.current.keep(); if (light) latest.current.onScene('lit'); }
  }, [state, carried, found, staticView]);
  // Celebrate each new result once.
  useEffect(() => {
    if (state !== 'ready' || !fresh) return;
    try { if (sessionStorage.getItem('cheered') === fresh) return; sessionStorage.setItem('cheered', fresh); } catch { /* Storage is turned off. */ }
    stage.current?.cheer(BUILDING.event);
  }, [state, fresh]);

  useEffect(() => {
    if (staticView) return;
    let active = true;
    setState('loading');
    const abort = new AbortController();
    const settle = (value, film = false) => {
      if (!active) return;
      setState(value);
      unveil();
      // The loading screen in index.html closes on this, and the sound gets ready for what comes: with `film`, the opening film.
      window.dispatchEvent(new CustomEvent('village-settled', { detail: { film } }));
    };
    const start = () => Promise.all([import('./stage'), import('./island')]).then(async ([{ openVillage }, { loadIsland }]) => {
      if (!active) return;
      const { night } = latest.current, island = await loadIsland({ night, signal: abort.signal, onProgress: detail => window.dispatchEvent(new CustomEvent('village-loading', { detail })) });
      if (!active) return;
      const film = latest.current.playing && firstVisit();
      const village = await openVillage(canvas.current, {
        island, signal: abort.signal, sharp: latest.current.sharp, light, places: latest.current.places, labels: labels.current,
        moving: () => latest.current.playing, night,
        covered: () => document.getElementById('loading-screen')?.open ?? false,
        onEnter: id => latest.current.enter(latest.current.places.find(p => p.id === id)),
        film, onFilm: scene => latest.current.onScene(scene),
        sound: (name, options) => latest.current.play(name, options),
        kept: latest.current.kept, onKept: light => { latest.current.keep(); if (light) latest.current.onScene('lit'); },
        onLost: () => { stage.current?.dispose(); stage.current = null; latest.current.onScene(null); settle('off'); },
      });
      if (!active) { village.dispose(); return; }
      stage.current = village;
      village.sky(latest.current.night);
      settle('ready', film);
    }).catch(error => { if (active) console.warn('The village stays a picture:', error); settle('off'); });
    const sight = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { sight.disconnect(); start(); } });
    sight.observe(canvas.current);
    return () => { active = false; unveil(); abort.abort(); sight.disconnect(); stage.current?.dispose(); stage.current = null; };
  }, [staticView, light]);

  function follow(event, place) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    enter(place);
  }

  const endTour = useCallback(() => { stage.current?.visit(null); onScene(null); }, [onScene]);

  return <div className="village-stage" data-state={state}>
    {/* Without the 3D view, the end of the story has its own picture. */}
    <img className="village-poster" src={state === 'off' && scene === 'lit' ? '/village/scenes/night/lamp.webp' : `/village/poster${night ? '-night' : ''}${upright() ? '-tall' : ''}.webp`} style={state === 'off' && scene === 'lit' ? { objectPosition: '76% 50%' } : undefined} alt="" width="1600" height="900" fetchPriority="high" />
    {!staticView && <>
      {/* A canvas can't be used again after its village is gone. */}
      <canvas key={light} ref={canvas} aria-hidden="true" />
      {state === 'ready' && <div className="village-zoom">
        <SoundSwitch />
        <button type="button" className="tour-small" aria-label="Take the tour" onClick={() => onScene('tour')}><Icon name="tour" size={24} /></button>
        <button type="button" aria-label="Zoom in" onClick={() => stage.current?.zoom(1.35)}><Icon name="plus" size={22} /></button>
        <button type="button" aria-label="Zoom out" onClick={() => stage.current?.zoom(1 / 1.35)}><Icon name="minus" size={22} /></button>
      </div>}
      <nav className="village-labels" aria-label="Village buildings">
        {places.map(place => <Link key={place.id} to={place.path} className="village-label" style={{ '--tint': place.color }}
          ref={node => { if (node) labels.current.set(place.id, node); else labels.current.delete(place.id); }}
          onClick={event => follow(event, place)} onFocus={() => stage.current?.show(place.id)} onBlur={() => stage.current?.hover(null)}
          onPointerEnter={() => stage.current?.hover(place.id)} onPointerLeave={() => stage.current?.hover(null)}>{on[place.id] > 0 && <b className="label-live">{on[place.id]} live</b>}{place.section}</Link>)}
      </nav>
      {scene && <div className="film-bars" aria-hidden="true">
        {/* The titles of the opening film, one to a shot: see FILM in camera.js. */}
        {scene === 'fly' && <>{CREDITS.map(([at, length, words], i) => <p key={i} className="film-credit" data-first={i ? undefined : ''} style={{ '--at': `${at}s`, '--for': `${length}s` }}>{words}</p>)}<p className="film-skip">Tap to skip</p></>}
        {scene === 'land' && <i className="film-flash" />}
      </div>}
      {scene === 'tour' && <Tour places={places} visit={id => stage.current?.visit(id)} onVisit={id => { onScene(null); enter(places.find(p => p.id === id)); }} onEnd={endTour} />}
    </>}
    {scene === 'lit' && <Finale onEnd={endTour} />}
  </div>;
}
