import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import api from '../api';
import { schedule, withResults } from '../live';
import { useFestival } from './FestivalContext';

const MINUTE = 6e4, HOUR = 36e5;
const LiveContext = createContext({ now: 0, events: null, workshops: null, pronites: null, items: [], error: null, news: null, preview: false, ahead: 0, want() {}, reload() {}, show() {} });

/** The time the site goes by: now, or the moment picked in a preview of the fest (FestPreview.jsx). */
export const useClock = () => useContext(LiveContext);
/** Events, workshops and pronites, kept up to date while the fest is on. `news` is a result from the last hour. */
export function useLive() {
  const live = useContext(LiveContext), { want } = live;
  useEffect(() => want(), [want]);
  return live;
}

export function LiveProvider({ children }) {
  const { data: fest } = useFestival();
  const { search, key } = useLocation();
  const [clock, setClock] = useState(Date.now);
  // How far a preview is ahead of the real time; null outside one.
  const [ahead, setAhead] = useState(null);
  const [data, setData] = useState({ events: null, workshops: null, pronites: null, error: null });
  const [viewers, setViewers] = useState(0);
  // Several parts of a page ask for the data, some of them later than others. Load it once per visit to a page.
  const visit = useRef(key), loaded = useRef(null);
  visit.current = key;

  useEffect(() => { const timer = setInterval(() => setClock(Date.now()), MINUTE / 4); return () => clearInterval(timer); }, []);

  // `/?preview` opens the site as it will be an hour into the fest, and `/?preview=2027-02-21T19:30` at that time in India.
  const asked = new URLSearchParams(search).get('preview');
  useEffect(() => {
    if (asked == null) return;
    const at = asked ? Date.parse(asked + '+05:30') : Date.parse(fest?.startDate) + HOUR;
    if (Number.isFinite(at)) { const real = Date.now(); setClock(real); setAhead(at - real); }
  }, [asked, fest?.startDate]);
  const preview = ahead != null, now = clock + (ahead ?? 0);
  /** Moves a preview to another time, or ends it with null. */
  const show = useCallback(at => setAhead(at == null ? null : at - clock), [clock]);

  const reload = useCallback(() => {
    setData(was => ({ ...was, error: null }));
    Promise.all([api.getEvents(), api.getWorkshops(), api.getPronites()])
      .then(([events, workshops, pronites]) => setData({ events, workshops, pronites, error: null }))
      .catch(error => setData(was => was.events ? was : { ...was, error }));
  }, []);
  const want = useCallback(() => {
    if (loaded.current !== visit.current) { loaded.current = visit.current; reload(); }
    setViewers(n => n + 1);
    return () => setViewers(n => n - 1);
  }, [reload]);

  const items = useMemo(() => schedule(data), [data]);
  const open = items.length > 0 && now > items[0].from - HOUR && now < Math.max(...items.map(i => i.till)) + 24 * HOUR;
  const watching = viewers > 0 && open;
  useEffect(() => {
    if (!watching) return;
    const check = () => { if (!document.hidden) api.getEvents().then(events => setData(was => ({ ...was, events }))).catch(() => { /* Keep what is there and try again later. */ }); };
    const timer = setInterval(check, preview ? 10e3 : MINUTE);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, [watching, preview]);

  const latest = useMemo(() => withResults(data.events)[0], [data.events]);
  const news = latest && clock - Date.parse(latest.resultsAt) < HOUR ? latest : null;
  const value = useMemo(() => ({ ...data, items, news, now, preview, ahead: ahead ?? 0, want, reload, show }), [data, items, news, now, preview, ahead, want, reload, show]);
  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}
