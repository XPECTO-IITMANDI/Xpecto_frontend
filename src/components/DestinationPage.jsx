import { destinations } from '../galaxy/destinations';

export default function DestinationPage({ world, title, eyebrow, compact = false, children }) {
  const destination = destinations.find(place => place.id === world);
  return (
    <section className={'page orbit-page world-' + world} style={{ '--ink': destination.color }}>
      <header className={'rift-header' + (compact ? ' rift-compact' : '')}>
        <div className="rift-scene" aria-hidden="true"><i /><b /></div>
        <div className="rift-heading">
          {eyebrow && <p className="rift-eyebrow">{eyebrow}</p>}
          <h1>{title || destination.section}</h1>
        </div>
      </header>
      {children}
    </section>
  );
}
