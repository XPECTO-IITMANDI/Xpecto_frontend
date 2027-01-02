import { useEffect, useMemo, useRef, useState } from 'react';
import { useFestival } from '../context/FestivalContext';
import { useLive } from '../context/LiveContext';
import { useMotion } from '../context/MotionContext';
import { useSound } from '../context/SoundContext';
import Icon from '../components/Icon';
import { Barfi } from '../components/Story';
import { chapters } from '../story';
import { festName, festivalDates, fmtMoney } from '../utils';

const SECONDS = 8;
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const list = words => words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;

/** What each stop says, from what the organisers have published. [building, headline, text] */
function stops({ fest, events, workshops, pronites }) {
  const when = festivalDates(fest?.startDate, fest?.endDate), prizes = events?.reduce((sum, event) => sum + (event.prizePool || 0), 0);
  const kinds = [...new Set((events || []).map(event => event.category).filter(Boolean))], acts = (pronites || []).map(night => night.title).filter(Boolean);
  return [
    ['lamp', 'The lamp of Kamand', `The night it burns, the fest begins. A storm blew it out and is still circling it, and its ${chapters.length} sparks are scattered over the island. Come, I’ll show you where.`],
    ['home', `This is ${festName(fest)}`, `${when ? `${when} at IIT Mandi. ` : ''}Every building on the island is a part of the fest, and every one hides a spark.`],
    ['events', events?.length ? count(events.length, 'event') : 'The Arena', `${kinds.length ? `${list(kinds.length > 4 ? [...kinds.slice(0, 3), 'more'] : kinds)}. ` : ''}${prizes ? `${fmtMoney(prizes)} in prizes to play for.` : 'Competitions for every kind of maker.'}`],
    ['workshops', workshops?.length ? count(workshops.length, 'workshop') : 'The Workshop Yard', 'Sit down with the tools and build something. Mind the sparks!'],
    ['pronites', acts.length ? list(acts.slice(0, 3)) : 'The Main Stage', acts.length ? 'Live on the pronite stage.' : 'The night shows happen here. The line-up will be announced on this stage.'],
    ['accommodations', 'Stay for all of it', 'Coming from another college? Book your stay on campus here.'],
    ['qrs', 'Through the front gate', 'Scan the QR at the desk, and you are checked in to your events, meals and stay.'],
    ['map', 'Find your way', 'From here you see the whole campus, with your own venues marked. Ready? Let’s go and find those sparks.'],
  ];
}

/** Flies from building to building with a caption for each. `visit(id)` moves the camera; `onVisit(id)` opens a building's page. */
export default function Tour({ places, visit, onVisit, onEnd }) {
  const { data: fest } = useFestival();
  const { events, workshops, pronites } = useLive();
  const { playing: moving } = useMotion();
  const { play, join } = useSound();
  const [at, setAt] = useState(0);
  const [running, setRunning] = useState(moving);
  const all = useMemo(() => stops({ fest, events, workshops, pronites }), [fest, events, workshops, pronites]);
  const [id, title, text] = all[at], place = places.find(p => p.id === id) || { title: 'The great lamp', color: '#e9a01c' }, last = at === all.length - 1;
  const next = useRef(null), latest = useRef({});
  latest.current = { visit, onEnd, play };

  useEffect(() => { latest.current.visit(id); latest.current.play('fly', { gain: .7 }); const timer = setTimeout(() => latest.current.play(id === 'lamp' ? 'spark' : id), 1500); return () => clearTimeout(timer); }, [id]);
  useEffect(() => { join(true); return () => join(false); }, [join]);
  useEffect(() => {
    next.current?.focus({ preventScroll: true });
    const key = event => { if (event.key === 'Escape') latest.current.onEnd(); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => last ? latest.current.onEnd() : setAt(at + 1), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [running, at, last]);

  return <section className="tour" aria-label="Tour of the island">
    <div className="tour-card" key={id}>
      <Barfi size={120} />
      <p className="tour-place" style={{ '--tint': place.color }}>{place.title}</p>
      <h2>{title}</h2>
      <p>{text}</p>
      {id !== 'lamp' && <button type="button" className="link-btn" onClick={() => onVisit(id)}>Go inside</button>}
    </div>
    <p className="sr-only" role="status">Stop {at + 1} of {all.length}: {title}</p>
    <div className="tour-steps" style={{ '--seconds': `${SECONDS}s` }} data-running={running || undefined}>
      {all.map(([stop], i) => <button key={stop} type="button" aria-label={`Stop ${i + 1}: ${places.find(p => p.id === stop)?.title || 'The great lamp'}`} aria-current={i === at || undefined} data-done={i < at || undefined} onClick={() => setAt(i)}><i /></button>)}
    </div>
    <div className="tour-buttons">
      <button type="button" className="btn btn-blue btn-small" onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Play'}</button>
      <button type="button" className="btn btn-blue btn-small" disabled={!at} onClick={() => setAt(at - 1)}>Back</button>
      <button ref={next} type="button" className="btn btn-gold btn-small" onClick={() => last ? onEnd() : setAt(at + 1)}>{last ? 'Finish' : 'Next'}</button>
    </div>
    <button type="button" className="tour-end" aria-label="End the tour" data-sound="close" onClick={onEnd}><Icon name="close" size={22} /></button>
  </section>;
}
