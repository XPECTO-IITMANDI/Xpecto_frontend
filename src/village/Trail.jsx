import { Link } from 'react-router';
import { Barfi, Gem, Progress } from '../components/Story';
import { useStory } from '../context/StoryContext';
import { chapterOf, chapters, nextChapter } from '../story';

/** The story from its beginning, and every place on the island as a stop on the way. */
export default function Trail({ places }) {
  const { found, complete } = useStory();
  const next = nextChapter(found), stops = [...places].sort((a, b) => (chapterOf(a.id)?.number || 99) - (chapterOf(b.id)?.number || 99));
  const nextPlace = next && places.find(place => place.id === next.id);
  return <section className="page trail" id="places" aria-labelledby="places-title">
    <div className="trail-top">
      <Barfi size={260} loading="lazy" />
      <div>
        <h2 id="places-title">The Lamp of Kamand</h2>
        <p>Every year a great lamp is lit above this valley, and that night the fest begins. But a storm has blown it out and scattered its {chapters.length} sparks, one to every place on the island. While the lamp is dark, the storm grows.</p>
        <p>I’m Barfi, and I know the way. Come with me from door to door, catch every spark, and we’ll light the lamp again. There’s something I should tell you on the way.</p>
        <div className="trail-go">
          {complete ? <p className="trail-done"><Gem size={30} />The lamp is lit!</p>
            : <Link className="btn btn-gold btn-big" to={nextPlace?.path || next.place.path}>{found.length ? `On to chapter ${next.number}` : 'Start with chapter 1'}</Link>}
          <span><Progress found={found} /><small>{found.length} of {chapters.length} sparks</small></span>
        </div>
      </div>
    </div>
    <ol className="trail-stops">{stops.map(place => {
      const chapter = chapterOf(place.id), caught = found.includes(place.id);
      return <li key={place.id} data-caught={caught || undefined} data-next={chapter && chapter.id === next?.id || undefined}>
        <Link className="place-card" to={place.path} style={{ '--tint': place.color }}>
          <img src={`/village/${place.id}.webp`} alt="" width="420" height="420" loading="lazy" decoding="async" />
          {chapter && <i className="trail-number" aria-hidden="true">{chapter.number}</i>}
          <span><b>{place.section}</b><small>{chapter ? chapter.name : place.blurb}</small></span>
          {chapter && <span className="trail-gem" role="img" aria-label={caught ? 'Spark found' : 'Spark still to find'}><Gem lit={caught} size={26} /></span>}
        </Link>
      </li>;
    })}</ol>
  </section>;
}
