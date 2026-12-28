import { createContext, useContext, useEffect } from 'react';
import api from '../api';
import useAsync from '../hooks/useAsync';
import { festName } from '../utils';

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
    const title = document.getElementById('loading-title');
    if (title && title.textContent !== festName(fest)) title.textContent = festName(fest);
  }, [state.data]);
  return <FestivalContext.Provider value={state}>{children}</FestivalContext.Provider>;
}
