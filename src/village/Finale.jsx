import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Barfi, Progress } from '../components/Story';
import { useFestival } from '../context/FestivalContext';
import { chapters } from '../story';
import { festName, festivalDates } from '../utils';

/** The end of the story, shown over the lit lamp. */
export default function Finale({ onEnd }) {
  const { data: fest } = useFestival(), when = festivalDates(fest?.startDate, fest?.endDate), first = useRef(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    const key = event => { if (event.key === 'Escape') onEnd(); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [onEnd]);
  return <section className="tour finale" aria-labelledby="finale-title">
    <div className="tour-card">
      <Barfi size={150} />
      <p className="tour-place" style={{ '--tint': '#e9a01c' }}>The end of the story</p>
      <h2 id="finale-title">The lamp is lit!</h2>
      <p>You found all {chapters.length} sparks, and the last one was you. The lamp of Kamand burns brighter than I have ever seen it, and the storm is gone. Thank you for staying. Now the fest can begin: see you at {festName(fest)}{when ? `, ${when}` : ''}!</p>
      <Progress found={chapters.map(chapter => chapter.id)} />
    </div>
    <div className="tour-buttons">
      <button ref={first} type="button" className="btn btn-blue btn-small" onClick={onEnd}>Back to the village</button>
      <Link className="btn btn-gold btn-small" to="/events">Pick your events</Link>
    </div>
  </section>;
}
