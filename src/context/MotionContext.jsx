import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const MotionContext = createContext({ playing: true, sharp: true, light: false, choose() {} });
/**
 * What makes the site comfortable for this visitor. `playing`: whether things may move. `sharp`: whether large screens
 * get the finest pictures of the village; `light`: whether the visitor asked for the lightest ones. `choose(name, value)`
 * keeps a choice for next time: 'motion' is 'full' or 'calm', and 'picture' is 'sharp' or 'light'.
 */
export const useMotion = () => useContext(MotionContext);

const read = name => { try { return localStorage.getItem(name); } catch { return null; } };
const prefersCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Whether to go easy on the visitor's data. */
const thrifty = () => !!navigator.connection?.saveData || /2g|3g/.test(navigator.connection?.effectiveType);

export function MotionProvider({ children }) {
  // A script in index.html has decided this already, so that nothing moves before the page's code is here.
  const [calm, setCalm] = useState(() => document.documentElement.dataset.motion === 'calm');
  const [picture, setPicture] = useState(() => read('picture'));
  const choose = useCallback((name, value) => {
    try { localStorage.setItem(name, value); } catch { /* Storage is turned off. */ }
    if (name === 'motion') setCalm(value === 'calm'); else setPicture(value);
  }, []);
  useEffect(() => { document.documentElement.dataset.motion = calm ? 'calm' : 'full'; }, [calm]);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)'), abort = new AbortController(), listen = { signal: abort.signal };
    // The device's own setting counts until something else is chosen here.
    query.addEventListener('change', () => { if (!read('motion')) setCalm(prefersCalm()); }, listen);
    // The opening screen is plain HTML in index.html, and tells us the answer this way.
    window.addEventListener('motion-choice', ({ detail }) => setCalm(detail === 'calm'), listen);
    return () => abort.abort();
  }, []);
  const value = useMemo(() => ({ playing: !calm, sharp: picture ? picture === 'sharp' : !thrifty(), light: picture === 'light', choose }), [calm, picture, choose]);
  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}
