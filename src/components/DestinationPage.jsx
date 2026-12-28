import { useSky } from '../context/SkyContext';
import { destinations } from '../village/destinations';

/** The banner every page opens with: a view of its building in the village. */
export default function DestinationPage({ world, title, eyebrow, intro, children }) {
  const place = destinations.find(d => d.id === world);
  const { night } = useSky();
  return (
    <section className={'page place-page world-' + world} style={{ '--tint': place.color }}>
      <header className="place-banner">
        <img src={`/village/scenes/${night || world === 'pronites' ? 'night/' : ''}${world}.webp`} alt="" width="1500" height="540" fetchPriority="high" />
        <div>
          <p className="place-eyebrow">{eyebrow || place.title}</p>
          <h1>{title || place.section}</h1>
          {intro && <p className="place-intro">{intro}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}
