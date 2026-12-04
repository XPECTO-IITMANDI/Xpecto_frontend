import { Link } from 'react-router';
import EventCard from './EventCard';
import { ShowcaseControls, useShowcase } from './Showcase';

export default function EventOrbit({ events }) {
  const count = events.length;
  const show = useShowcase(count);
  return <section aria-label="Event carousel" className="event-orbit">
    <div className="orbit-stage" {...show.region}>
      <div className="orbit-axis" aria-hidden="true"><i /></div>
      {events.map((event, i) => {
        let offset = (i - show.active + count) % count;
        if (offset > count / 2) offset -= count;
        const angle = offset * (count === 2 ? 1.7 : 2 * Math.PI / Math.min(count, 5));
        const depth = (1 - Math.cos(angle)) / 2;
        return <div key={event.id} className="orbit-event" hidden={Math.abs(offset) > 2}
          style={{'--x': Math.sin(angle), '--depth':depth, '--turn': -Math.sin(angle)*24+'deg',zIndex:10-Math.abs(offset)}}>
          <div className="orbit-carrier" style={{animationDelay: -i * 1.3 + 's'}} inert={offset !== 0 || undefined}><EventCard event={event} index={i} /></div>
          {offset !== 0 && <Link className="orbit-hit" to={'/events/' + event.id} aria-label={event.name} />}
        </div>;
      })}
    </div>
    <ShowcaseControls show={show} count={count} noun="event"/>
  </section>;
}
