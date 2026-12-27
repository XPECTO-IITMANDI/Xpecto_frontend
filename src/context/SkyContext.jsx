import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const SkyContext = createContext({ night: false, toggle() {} });
/** Whether it is night on the site. A script in index.html decides this first, from the time in Mandi. */
export const useSky = () => useContext(SkyContext);

const root = () => document.documentElement;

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
  const value = useMemo(() => ({ night, toggle }), [night, toggle]);
  return <SkyContext.Provider value={value}>{children}</SkyContext.Provider>;
}
