import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useClock } from '../context/LiveContext';
import { useFestival } from '../context/FestivalContext';
import { nightAt, useSky } from '../context/SkyContext';
import { fmtDay, fmtTime, istDay } from '../utils';
import '../styles/live.css';

const QUARTER = 9e5, HOUR = 36e5;

/** Shows the site as it will be at a chosen moment of the fest. Opens with /?preview (see LiveContext.jsx). */
export default function FestPreview() {
  const { preview, now, show } = useClock();
  const { data: fest } = useFestival();
  const { follow } = useSky();
  const navigate = useNavigate();
  const night = nightAt(now);

  useEffect(() => {
    document.documentElement.toggleAttribute('data-preview', preview);
    if (preview) follow(night);
  }, [preview, night, follow]);
  if (!preview || !fest?.startDate) return null;

  const start = Date.parse(fest.startDate) - HOUR, end = Date.parse(fest.endDate || fest.startDate) + 3 * HOUR;
  const when = `${fmtDay(istDay(now))}, ${fmtTime(now)}`;
  return <aside className="fest-preview" aria-label="Preview of the fest">
    <p><b>Preview</b> <time>{when}</time></p>
    <input type="range" min={start} max={end} step={QUARTER} value={now} onChange={event => show(Number(event.target.value))} aria-label="Time during the fest" aria-valuetext={when} />
    <button type="button" onClick={() => { show(null); follow(null); navigate(window.location.pathname, { replace: true, preventScrollReset: true }); }}>End preview</button>
  </aside>;
}
