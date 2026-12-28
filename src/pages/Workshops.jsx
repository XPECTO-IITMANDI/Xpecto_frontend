import api from '../api';
import DestinationPage from '../components/DestinationPage';
import SessionList from '../components/SessionList';

export default function Workshops() {
  return (
    <DestinationPage world="workshops" intro="Hands-on sessions at IIT Mandi. Explore the workshops below and reserve your seat.">
      <SessionList kind="workshop" path="/workshops" load={api.getWorkshops} heading="Timetable" unit="session" empty="No workshops scheduled yet. Check back soon." />
    </DestinationPage>
  );
}
