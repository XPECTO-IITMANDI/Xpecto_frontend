import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const SkyContext = createContext({ night: false, toggle() {}, follow() {} });
/** Whether it is night on the site. A script in index.html decides this first, from the time in Mandi. */
export const useSky = () => useContext(SkyContext);

const root = () => document.documentElement;
/** Whether it is dark in Mandi at this time, by the same hours as in index.html. */
export const nightAt = time => { const hour = (time / 36e5 + 5.5) % 24; return hour < 6 || hour >= 18; };

export function SkyProvider({ children }) {
  const [night, setNight] = useState(() => root().dataset.sky === 'night');
  useEffect(() => {
    root().dataset.sky = night ? 'night' : 'day';
    document.head.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? '#0b1648' : '#14508f');
  }, [night]);
  const toggle = useCallback(() => setNight(was => {
    // The choice lasts for this visit. After that the site follows the clock again.
    try { sessionStorage.setItem('sky', was ? 'day' : 'night'); } catch { /* Storage is turned off. */ }
    return !was;
  }), []);
  /** Makes it night or day without counting as a choice. `null` goes back to the choice, or else to the clock. */
  const follow = useCallback(wanted => {
    let chosen;
    try { chosen = sessionStorage.getItem('sky'); } catch { /* Storage is turned off. */ }
    setNight(wanted ?? (chosen ? chosen === 'night' : nightAt(Date.now())));
  }, []);
  const value = useMemo(() => ({ night, toggle, follow }), [night, toggle, follow]);
  return <SkyContext.Provider value={value}>{children}</SkyContext.Provider>;
}
