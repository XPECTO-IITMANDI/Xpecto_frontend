import { useFestival } from '../context/FestivalContext';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router';
import api from '../api';
import useAsync from '../hooks/useAsync';
import useRegisterFlow from '../hooks/useRegisterFlow';
import useResumeRegistration from '../hooks/useResumeRegistration';
import DestinationPage from '../components/DestinationPage';
import AccommodationModal from '../components/AccommodationModal';
import StatusBadge from '../components/StatusBadge';
import { fmtMoney } from '../utils';
import campus from '../assets/iit-mandi-campus.jpg';

/** On-site booking, used when no Google Form link is set. */
function Booking() {
  const { user } = useAuth();
  const flow = useRegisterFlow();
  const { data, error, reload } = useAsync(() => Promise.all([api.getAccommodationInfo(), api.getEvents(), user ? api.myAccommodationRegistrations() : []]), [user]);
  const current = data?.[2].find(r => r.status !== 'rejected');
  const book = () => flow.start({ id: 'stay' }, '/accommodations?register=stay');
  useResumeRegistration(!!(user && data), () => { if (!current) book(); });

  if (error) return <p>Booking details could not load. <button type="button" className="link-btn" onClick={reload}>Try again</button></p>;
  if (!data) return <p role="status">Loading booking details…</p>;
  const [info, events] = data;
  return <>
    {current ? <p>{current.targetName} <StatusBadge status={current.status} /><br /><Link to="/qrs">View check-in status</Link></p> : <>
      <p>{fmtMoney(info.pricePerDay)} per person per day.</p>
      <button type="button" className="btn" onClick={book}>Book accommodation</button>
    </>}
    {flow.target && <AccommodationModal maxDays={info.maxDays} pricePerDay={info.pricePerDay} events={events} onClose={flow.close} onSuccess={reload} />}
  </>;
}

export default function StayPreview() {
  const fest = useFestival();
  const formUrl = fest.data?.accommodationFormUrl;

  return <DestinationPage world="accommodations">
    <div className="panel stay-card">
      <img src={fest.data?.heroImageUrl || campus} width="984" height="465" alt="" decoding="async" />
      <div>
        <h2>Accommodation registration</h2>
        {!fest.data && fest.loading ? <p role="status">Checking registration…</p>
          : fest.error ? <p>Registration details could not load. <button type="button" className="link-btn" onClick={fest.reload}>Try again</button></p>
          : formUrl ? <a className="btn" href={formUrl} target="_blank" rel="noreferrer">Open registration form</a>
          : fest.data?.accommodationOpen ? <Booking />
          : <strong>Registration opening soon</strong>}
      </div>
    </div>
  </DestinationPage>;
}
