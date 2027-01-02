import { useSky } from '../context/SkyContext';
import { chapterOf } from '../story';
import { destinations } from '../village/destinations';
import { Chapter } from './Story';

// People come to these pages to get something done, so the story waits below.
const BUSY = ['qrs', 'account'];

/** The banner every page opens with, a view of its building in the village, and its chapter of the story unless `chapter` is false. */
export default function DestinationPage({ world, title, eyebrow, intro, chapter = true, children }) {
  const place = destinations.find(d => d.id === world);
  const { night } = useSky();
  const story = chapter && chapterOf(world) && <Chapter id={world} />, late = BUSY.includes(world);
  return (
    <section className={'page place-page world-' + world} style={{ '--tint': place.color }}>
      <header className="place-banner">
        <span className="place-view"><img src={`/village/scenes/${night || world === 'pronites' ? 'night/' : ''}${world}.webp`} alt="" width="1500" height="540" fetchPriority="high" /></span>
        <div>
          <p className="place-eyebrow">{eyebrow || place.title}</p>
          <h1>{title || place.section}</h1>
          {intro && <p className="place-intro">{intro}</p>}
        </div>
      </header>
      {!late && story}
      {children}
      {late && story}
    </section>
  );
}
