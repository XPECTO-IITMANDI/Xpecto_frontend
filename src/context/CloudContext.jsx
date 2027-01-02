import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { destinationModules } from '../destinationModules';
import { destinations } from '../village/destinations';
import { useMotion } from './MotionContext';
import { useSky } from './SkyContext';
import { useSound } from './SoundContext';

const CloudContext = createContext(() => Promise.resolve());
/** travel(path, delay): after `delay` ms the screen flies into a bank of clouds, the page changes behind them, and they rush past. */
export const useTravel = () => useContext(CloudContext);

const CLOSE_MS = 640, OPEN_MS = 950, LONGEST_WAIT_MS = 2500;
const wait = ms => new Promise(done => setTimeout(done, ms));
const drawn = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));

// [picture, middle across and down in % of the screen, width in vmax, delay in ms, mirrored], from the furthest to the
// nearest. Each comes in from its own side, and leaves past the camera on that side.
const BANK = [
  [3, 20, 12, 68, 40], [3, 82, 15, 68, 70, true], [1, 24, 94, 72, 60], [1, 78, 96, 72, 30, true], [4, 50, 50, 64, 100],
  [2, 3, 36, 60, 20], [2, 98, 42, 60, 50, true], [4, 28, 64, 62, 80, true], [1, 72, 32, 64, 110], [4, 76, 74, 62, 70],
  [1, 36, 24, 60, 120, true], [3, 50, 104, 86, 90], [1, 5, 88, 66, 0], [2, 99, 92, 62, 10],
];
const picture = (name, night) => `/village/clouds/${name}-${night ? 'night' : 'day'}.webp`;
const Bank = ({ night }) => BANK.map(([name, x, y, width, delay, mirrored], i) => {
  const side = x < 50 || (x === 50 && i % 2) ? -1 : 1;
  return <img key={i} src={picture(name, night)} alt="" decoding="sync" draggable="false" style={{
    left: `${x}%`, top: `${y}%`, width: `${width}vmax`, '--side': side, '--rise': `${((y - 50) * .5).toFixed(1)}vmax`,
    '--late': `${delay}ms`, '--leave': `${Math.round(Math.abs(x - 50) * 3)}ms`, '--turn': mirrored ? -1 : 1,
  }} />;
});

export function CloudProvider({ children }) {
  const { playing } = useMotion();
  const { play } = useSound();
  const navigate = useNavigate();
  const { night } = useSky();
  const [state, setState] = useState('open');
  // The clouds are fetched as soon as the village stands, so that they are here before the first tap.
  useEffect(() => {
    if (!playing) return;
    const fetchAll = () => { for (const name of [1, 2, 3, 4]) new Image().src = picture(name, night); };
    if (document.querySelector('.village-stage[data-state=ready]')) { fetchAll(); return; }
    window.addEventListener('village-settled', fetchAll, { once: true });
    return () => window.removeEventListener('village-settled', fetchAll);
  }, [playing, night]);
  // A page starts loading as soon as someone points at a link to it, or moves to it with the keyboard: its code, and
  // the view in its banner, so both are here by the time the clouds part. Not on a connection that saves data.
  useEffect(() => {
    const abort = new AbortController(), asked = new Set();
    const want = event => {
      const link = event.target.closest?.('a[href^="/"]');
      if (!link) return;
      const { pathname } = new URL(link.href), key = `${pathname} ${night}`;
      if (asked.has(key)) return;
      asked.add(key);
      destinationModules[pathname]?.().catch(() => asked.delete(key));
      const place = destinations.find(p => p.path === pathname);
      if (place && place.id !== 'home' && !navigator.connection?.saveData) new Image().src = `/village/scenes/${night || place.id === 'pronites' ? 'night/' : ''}${place.id}.webp`;
    };
    for (const type of ['pointerover', 'focusin', 'touchstart']) document.addEventListener(type, want, { signal: abort.signal, passive: true });
    return () => abort.abort();
  }, [night]);
  const travel = useCallback(async (path, delay = 0) => {
    if (!playing) { navigate(path); return; }
    const page = destinationModules[path]?.().catch(() => {});
    if (delay) await wait(delay);
    setState('closing');
    play('whoosh');
    await wait(CLOSE_MS);
    await Promise.race([page, wait(LONGEST_WAIT_MS)]);
    navigate(path);
    // Whatever the new page needs to get going stays hidden.
    await Promise.race([drawn(), wait(400)]);
    setState('opening');
    play('part');
    await wait(OPEN_MS);
    setState('open');
  }, [playing, navigate, play]);
  return <CloudContext.Provider value={travel}>
    {children}
    {state !== 'open' && <div className="clouds" data-state={state} aria-hidden="true"><Bank night={night} /></div>}
  </CloudContext.Provider>;
}
