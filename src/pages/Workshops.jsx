import '../styles/workshop-orbit.css';
import api from '../api';
import SessionList from '../components/SessionList';
import WorkshopWheel from '../components/WorkshopWheel';

export default function Workshops() {
  return (
    <section className="page orbit-page world-workshops workshop-port" aria-labelledby="workshop-title">
      <WorkshopWheel />
      <SessionList kind="workshop" path="/workshops" load={api.getWorkshops} heading="Timetable" unit="session" empty="No workshops scheduled yet. Check back soon." />
    </section>
  );
}
