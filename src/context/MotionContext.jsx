import { createContext, useContext, useEffect, useState } from 'react';

export const MotionContext = createContext({ playing: true });
export const useMotion = () => useContext(MotionContext);

export function useMotionPreference() {
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return { playing: !reduced };
}
