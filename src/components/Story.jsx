import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTravel } from '../context/CloudContext';
import { useMotion } from '../context/MotionContext';
import { useSky } from '../context/SkyContext';
import { useStory } from '../context/StoryContext';
import { chapterOf, chapters, nextChapter } from '../story';

/** A spark of the great lamp: a cut crystal, or its empty setting. */
export const Gem = ({ lit = true, size = 24 }) => <svg className="gem" data-lit={lit || undefined} aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" strokeLinejoin="round">
  {lit ? <><path d="M12 1.5 19 12l-7 10.5L5 12z" fill="#ffc02c" stroke="#1a2147" strokeWidth="1.8" /><path d="M12 3.2 9 12l3 8.8z" fill="#fff3b0" /><path d="M12 3.2V12h5.6z" fill="#ffe27a" /><path d="M12 20.8V12h5.6z" fill="#ff9f1c" /></>
    : <path d="M12 1.5 19 12l-7 10.5L5 12z" fill="#0d1a4d59" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.6 2.2" />}
</svg>;

/** One mark for every spark, filled in as they are found. */
export const Progress = ({ found }) => <span className="pips" role="img" aria-label={`${found.length} of ${chapters.length} sparks found`}>{chapters.map(({ id }) => <i key={id} data-on={found.includes(id) || undefined} />)}</span>;

export const Barfi = ({ size = 120, ...rest }) => <img className="barfi" src={`/village/${size > 100 ? '' : 'small/'}barfi.webp`} alt="" width={size} height={size} decoding="async" {...rest} />;

/** How many sparks the visitor has, in the header. It leads to the trail on the home page. */
export function SparkCount() {
  const { found } = useStory();
  return <Link className="spark-count" to="/#places" aria-label={`${found.length} of ${chapters.length} sparks found. See the trail`}><Gem size={22} /><b>{found.length}</b><span>/{chapters.length}</span></Link>;
}

/** Sends a copy of the crystal from the button to the count in the header. */
function toss(button) {
  const goal = [...document.querySelectorAll('.spark-count')].find(node => node.offsetWidth && node.getBoundingClientRect().bottom > 0), from = button.querySelector('.gem').getBoundingClientRect();
  const to = goal?.getBoundingClientRect() || { left: from.left, top: from.top - 160, width: 20, height: 20 }, gem = button.querySelector('.gem').cloneNode(true);
  gem.classList.add('gem-flying');
  Object.assign(gem.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.append(gem);
  const x = to.left + 8 - from.left, y = to.top + to.height / 2 - from.top - from.height / 2;
  gem.animate([{ transform: 'none' }, { transform: `translate(${x * .25}px,${y * .25 - 90}px) scale(1.9) rotate(140deg)`, offset: .45 }, { transform: `translate(${x}px,${y}px) scale(.7) rotate(360deg)` }], { duration: 850, easing: 'cubic-bezier(.4,0,.5,1)' })
    .finished.catch(() => {}).then(() => { gem.remove(); goal?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 320 }); });
}

/** Barfi's part of the story for a page, with its spark to catch. */
export function Chapter({ id }) {
  const { found, find } = useStory();
  const { playing } = useMotion();
  const travel = useTravel();
  const [fresh, setFresh] = useState(false), after = useRef(null);
  const { number, name, line } = chapterOf(id), caught = found.includes(id), next = nextChapter(found, id);
  function pick(event) {
    if (playing) toss(event.currentTarget);
    find(id); setFresh(true);
    // The button is gone now, so the keyboard moves on to what took its place.
    requestAnimationFrame(() => after.current?.focus({ preventScroll: true }));
  }
  const go = path => event => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); travel(path); };
  return <aside className="chapter" data-caught={caught || undefined} aria-label={`The story, chapter ${number}: ${name}`}>
    <Barfi size={132} />
    <div className="chapter-text">
      <p className="chapter-name"><span>Chapter {number}</span>{name}</p>
      <p>{line}</p>
    </div>
    <div className="chapter-spark">
      {!caught ? <button type="button" className="btn btn-gold" data-sound="spark" onClick={pick}><Gem size={30} />Catch the spark</button> : <>
        <p role="status"><Gem size={26} />{found.length === chapters.length ? 'You have every spark!' : fresh ? `Got it! ${found.length} of ${chapters.length}` : `Spark ${found.length > 1 ? `found, ${found.length} of ${chapters.length}` : 'found'}`}</p>
        {next ? <Link ref={after} className="btn btn-blue btn-small" to={next.place.path} onClick={go(next.place.path)}>Next: {next.place.section}</Link>
          : <Link ref={after} className="btn btn-gold btn-small" to="/" onClick={go('/')}>Light the lamp</Link>}
      </>}
    </div>
  </aside>;
}

/** The way on to the next chapter, at the foot of a page. */
export function NextStop({ pathname }) {
  const { found } = useStory();
  const { night } = useSky();
  const travel = useTravel();
  const here = chapters.find(({ place }) => place.path === pathname) || (pathname === '/profile' && chapterOf('account'));
  if (!here || here.id === 'home') return null;
  const next = nextChapter(found, here.id), path = next ? next.id === 'home' ? '/about' : next.place.path : '/';
  const follow = event => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); travel(path); };
  return <nav className="page next-stop" aria-label="The story goes on">
    <Link to={path} onClick={follow} style={{ '--tint': next?.place.color || '#ffb52e' }}>
      <img className="next-view" src={`/village/scenes/${!next || (night && next.id !== 'home') || next.id === 'pronites' ? 'night/' : ''}${!next || next.id === 'home' ? 'lamp' : next.id}.webp`} alt="" width="1500" height="540" loading="lazy" decoding="async" />
      <span className="next-text">{next ? <><small>Next stop, chapter {next.number}</small><b>{next.place.section}</b><span>{next.name}</span></> : <><small>You have all {chapters.length} sparks</small><b>Light the lamp</b><span>Barfi is waiting at the village</span></>}</span>
      <Barfi size={150} loading="lazy" />
    </Link>
  </nav>;
}
