import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { isLive } from '../live';
import { useClock } from './LiveContext';
import { useSky } from './SkyContext';

const SoundContext = createContext({ on: false, toggle() {}, play() {}, join() {}, film() {}, volume: 1, setVolume() {} });
/**
 * The site's sounds. `play(name)` plays one of the effects in sound/effects.js, and does nothing while sound is off.
 * `join(true)` brings in the music's drums, for the tour. `film(true)` holds the score back while the opening film plays
 * its own music; when it ends, the score starts from its first bar.
 */
export const useSound = () => useContext(SoundContext);

// Sounds for controls that don't name their own with data-sound.
const PRESSABLE = 'a[href],button,summary,select,label,input[type=checkbox],input[type=radio],[role=tab]';
const GRAND = '.btn-gold,.btn-big,.hud-main';

const remembered = () => { try { return localStorage.getItem('sound') === 'on'; } catch { return false; } };
const loudness = () => { try { return Number(localStorage.getItem('volume') ?? 1); } catch { return 1; } };

/** Sound stays off until the visitor turns it on (the opening screen asks), and the answer is kept for next time. */
export function SoundProvider({ children }) {
  const [on, setOn] = useState(remembered), [volume, setLevel] = useState(loudness);
  const [joined, join] = useState(false), [filming, film] = useState(false);
  const engine = useRef(null), wanted = useRef(on), running = useRef(null);
  const { night } = useSky();
  const { items, now } = useClock();
  const { pathname } = useLocation();
  const [away, setAway] = useState(false);
  const live = joined || items.some(item => isLive(item, now));
  const home = pathname === '/' || pathname === '/about';
  // Organisers at work and people scanning a QR get buttons that click, and quiet otherwise.
  const busy = pathname.startsWith('/admin') || pathname === '/qrs';
  const scene = useMemo(() => ({ night, live, film: filming, music: busy ? 0 : home && !away ? 1 : .55, air: busy ? 0 : home && !away ? 1 : .18 }), [night, live, filming, busy, home, away]);
  const latest = useRef(scene);
  latest.current = scene;
  useEffect(() => { engine.current?.then?.(it => it?.scene(scene)); }, [scene]);

  /** Must run inside a click or key press the first time, or the browser keeps the page silent. */
  const start = useCallback(() => {
    if (engine.current) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || !window.OfflineAudioContext) return;
    const context = new Context({ latencyHint: 'interactive' });
    context.resume();
    engine.current = import('../sound/engine').then(({ createEngine }) => {
      const made = createEngine(context);
      made.volume(loudness());
      made.on(wanted.current && !document.hidden);
      made.prepare().then(() => made.scene(latest.current));
      running.current = made;
      return made;
    }).catch(() => { engine.current = null; context.close(); });
  }, []);

  const choose = useCallback(value => {
    wanted.current = value;
    setOn(value);
    try { localStorage.setItem('sound', value ? 'on' : 'off'); } catch { /* Storage is turned off. */ }
    if (value) start();
    engine.current?.then(it => it?.on(value));
  }, [start]);
  const toggle = useCallback(() => choose(!wanted.current), [choose]);
  /** From 0 to 1. Turning it up from nothing turns the sound on, and all the way down turns it off. */
  const setVolume = useCallback(level => {
    if (level) { setLevel(level); try { localStorage.setItem('volume', level); } catch { /* Storage is turned off. */ } }
    engine.current?.then?.(it => it?.volume(level));
    if (!!level !== wanted.current) choose(!!level);
  }, [choose]);
  const play = useCallback((name, options) => { if (wanted.current && !document.hidden) engine.current?.then(it => it?.play(name, options)); }, []);

  useEffect(() => {
    const abort = new AbortController(), listen = { signal: abort.signal, capture: true, passive: true };
    // Someone who had sound on last time gets it back with their first tap.
    const wake = () => { if (wanted.current) start(); };
    for (const type of ['pointerup', 'keydown']) window.addEventListener(type, wake, listen);
    window.addEventListener('click', event => {
      const control = event.target.closest?.('[data-sound]') || event.target.closest?.(PRESSABLE);
      if (!control || control.disabled) return;
      const name = control.dataset.sound || (control.matches(GRAND) ? 'press' : 'tap');
      if (name !== 'none') play(name);
      if (wanted.current) navigator.vibrate?.(8);
    }, listen);
    // Have the sounds here by the time the opening screen has its answer. They are made on the spot, not downloaded.
    window.addEventListener('village-settled', ({ detail }) => {
      let said; try { said = localStorage.getItem('sound'); } catch { /* Storage is turned off. */ }
      if (!(said ? said === 'on' : document.getElementById('loading-screen')?.open) || !window.OfflineAudioContext) return;
      import('../sound/engine').then(({ rehearse }) => rehearse(latest.current.night, !!detail?.film)).catch(() => { /* It is asked for again when it is needed. */ });
    }, { ...listen, once: true });
    // The opening screen is plain HTML in index.html, and tells us the answer this way.
    window.addEventListener('sound-choice', event => choose(event.detail), listen);
    // A page in the background makes no noise.
    document.addEventListener('visibilitychange', () => engine.current?.then(it => {
      if (!it) return;
      if (document.hidden) it.context.suspend(); else { it.context.resume(); it.on(wanted.current); }
    }), listen);
    return () => { abort.abort(); };
  }, [choose, play, start]);
  useEffect(() => () => { engine.current?.then(it => it?.close()); engine.current = running.current = null; }, []);

  // The music moves whatever shows it (`data-meter`): the sound switch, and the title over the village. Their CSS reads `--level`, from 0 to 1.
  useEffect(() => {
    if (!on) return;
    let frame, last = 0, smooth = 0;
    const step = now => {
      frame = requestAnimationFrame(step);
      if (now - last < 33 || document.hidden || !running.current) return;
      last = now;
      const heard = Math.min(1, running.current.level() * 4.5);
      smooth += (heard - smooth) * (heard > smooth ? .45 : .1);
      for (const node of document.querySelectorAll('[data-meter]')) node.style.setProperty('--level', smooth.toFixed(3));
    };
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); for (const node of document.querySelectorAll('[data-meter]')) node.style.removeProperty('--level'); };
  }, [on]);

  // Below the village the sea is out of earshot.
  useEffect(() => {
    const village = home && document.querySelector('.village-hero');
    if (!village) return;
    const sight = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting));
    sight.observe(village);
    return () => { sight.disconnect(); setAway(false); };
  }, [home]);

  const value = useMemo(() => ({ on, toggle, play, join, film, volume, setVolume }), [on, toggle, play, film, volume, setVolume]);
  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}
