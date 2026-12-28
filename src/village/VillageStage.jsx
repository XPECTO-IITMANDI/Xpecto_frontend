import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTravel } from '../context/CloudContext';
import { useClock } from '../context/LiveContext';
import { useMotion } from '../context/MotionContext';
import { useSky } from '../context/SkyContext';
import Icon from '../components/Icon';
import { BUILDING, isLive } from '../live';

/** The 3D village. The poster shows until it is ready, and stays if WebGL is unavailable. */
export default function VillageStage({ places, staticView }) {
  const canvas = useRef(null), stage = useRef(null), labels = useRef(new Map());
  const [state, setState] = useState('loading');
  const { playing } = useMotion();
  const { night } = useSky();
  const { items, now, news } = useClock();
  // How many sessions are on in each building.
  const on = {};
  for (const item of items) if (isLive(item, now)) on[BUILDING[item.kind]] = (on[BUILDING[item.kind]] || 0) + 1;
  const lit = Object.keys(on).sort().join(' '), fresh = news && news.id + news.resultsAt;
  const travel = useTravel();

  const enter = useCallback(place => {
    stage.current?.enter(place.id);
    travel(place.path).then(() => stage.current?.leave());
  }, [travel]);
  const latest = useRef({});
  latest.current = { places, playing, enter, night };
  useEffect(() => stage.current?.sky(night), [night]);
  useEffect(() => { if (state === 'ready') stage.current?.live(lit.split(' ')); }, [state, lit]);
  // Celebrate each new result once.
  useEffect(() => {
    if (state !== 'ready' || !fresh) return;
    try { if (sessionStorage.getItem('cheered') === fresh) return; sessionStorage.setItem('cheered', fresh); } catch { /* Storage is turned off. */ }
    stage.current?.cheer(BUILDING.event);
  }, [state, fresh]);

  useEffect(() => {
    if (staticView) return;
    let active = true;
    const settle = value => {
      if (!active) return;
      setState(value);
      // The loading screen in index.html closes on this.
      window.dispatchEvent(new Event('village-settled'));
    };
    const start = () => import('./stage').then(({ openVillage }) => {
      if (!active) return;
      stage.current = openVillage(canvas.current, {
        places: latest.current.places, labels: labels.current,
        moving: () => latest.current.playing, night: latest.current.night,
        covered: () => document.getElementById('loading-screen')?.open ?? false,
        onEnter: id => latest.current.enter(latest.current.places.find(p => p.id === id)),
        onLost: () => { stage.current?.dispose(); stage.current = null; settle('off'); },
      });
      settle('ready');
    }).catch(() => settle('off'));
    const sight = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { sight.disconnect(); start(); } });
    sight.observe(canvas.current);
    return () => { active = false; sight.disconnect(); stage.current?.dispose(); stage.current = null; };
  }, [staticView]);

  function follow(event, place) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    enter(place);
  }

  return <div className="village-stage" data-state={state}>
    <img className="village-poster" src={night ? '/village/poster-night.webp' : '/village/poster.webp'} alt="" width="1600" height="900" fetchPriority="high" />
    {!staticView && <>
      <canvas ref={canvas} aria-hidden="true" />
      {state === 'ready' && <div className="village-zoom">
        <button type="button" aria-label="Zoom in" onClick={() => stage.current?.zoom(1.35)}><Icon name="plus" size={22} /></button>
        <button type="button" aria-label="Zoom out" onClick={() => stage.current?.zoom(1 / 1.35)}><Icon name="minus" size={22} /></button>
      </div>}
      <nav className="village-labels" aria-label="Village buildings">
        {places.map(place => <Link key={place.id} to={place.path} className="village-label" style={{ '--tint': place.color }}
          ref={node => { if (node) labels.current.set(place.id, node); else labels.current.delete(place.id); }}
          onClick={event => follow(event, place)} onFocus={() => stage.current?.show(place.id)} onBlur={() => stage.current?.hover(null)}
          onPointerEnter={() => stage.current?.hover(place.id)} onPointerLeave={() => stage.current?.hover(null)}>{on[place.id] > 0 && <b className="label-live">{on[place.id]} live</b>}{place.section}</Link>)}
      </nav>
    </>}
  </div>;
}
