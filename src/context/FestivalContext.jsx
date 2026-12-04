import { createContext, useContext, useEffect } from 'react';
import api from '../api';
import useAsync from '../hooks/useAsync';

const FestivalContext = createContext({});
export const useFestival = () => useContext(FestivalContext);

export function FestivalProvider({ children }) {
  const state = useAsync(api.getFest);
  useEffect(() => {
    window.addEventListener('fest-info-updated', state.reload);
    return () => window.removeEventListener('fest-info-updated', state.reload);
  }, [state.reload]);
  useEffect(() => {
    const fest = state.data;
    if (!fest) return;
    const title = document.getElementById('intro-festival-title');
    if (title?.firstChild) {
      title.firstChild.textContent = fest.name;
      title.querySelectorAll('.intro-tear').forEach(tear => { tear.textContent = fest.name; });
    }
    const tagline = document.getElementById('intro-tagline');
    if (tagline) tagline.textContent = fest.tagline;
  }, [state.data]);
  return <FestivalContext.Provider value={state}>{children}</FestivalContext.Provider>;
}
