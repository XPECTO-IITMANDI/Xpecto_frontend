import { createContext, useCallback, useContext, useState } from 'react';
import { useNavigate } from 'react-router';
import { destinationModules } from '../destinationModules';
import { useMotion } from './MotionContext';
import { useSound } from './SoundContext';

const CloudContext = createContext(() => Promise.resolve());
/** travel(path, delay): after `delay` ms clouds close over the screen, the page changes behind them, and they part again. */
export const useTravel = () => useContext(CloudContext);

const CLOSE_MS = 520, OPEN_MS = 700, LONGEST_WAIT_MS = 2500;
const wait = ms => new Promise(done => setTimeout(done, ms));

const puffs = [[60, 80, 90], [150, 40, 80], [230, 110, 100], [120, 190, 120], [250, 260, 110], [80, 320, 110], [200, 390, 120], [280, 490, 90], [100, 470, 120], [180, 570, 110], [260, 640, 90], [60, 640, 110]];
const Bank = () => <svg viewBox="0 0 400 700" preserveAspectRatio="none">
  <path fill="#fff" d="M-10-20H210V720H-10z" />
  {puffs.map(([x, y, r]) => <g key={`${x},${y}`}>
    <circle cx={x + 12} cy={y + 14} r={r} fill="#c4def8" />
    <circle cx={x} cy={y} r={r} fill="#fff" />
  </g>)}
</svg>;

export function CloudProvider({ children }) {
  const { playing } = useMotion();
  const { play } = useSound();
  const navigate = useNavigate();
  const [state, setState] = useState('open');
  const travel = useCallback(async (path, delay = 0) => {
    if (!playing) { navigate(path); return; }
    const page = destinationModules[path]?.().catch(() => {});
    if (delay) await wait(delay);
    setState('closing');
    play('whoosh');
    await wait(CLOSE_MS);
    await Promise.race([page, wait(LONGEST_WAIT_MS)]);
    navigate(path);
    setState('opening');
    play('part');
    await wait(OPEN_MS);
    setState('open');
  }, [playing, navigate, play]);
  return <CloudContext.Provider value={travel}>
    {children}
    {state !== 'open' && <div className="clouds" data-state={state} aria-hidden="true"><Bank /><Bank /></div>}
  </CloudContext.Provider>;
}
