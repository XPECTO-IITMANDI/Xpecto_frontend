import { useFestival } from '../context/FestivalContext';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router';
import api from '../api';
import useAsync from '../hooks/useAsync';
import useRegisterFlow from '../hooks/useRegisterFlow';
import useResumeRegistration from '../hooks/useResumeRegistration';
import AccommodationModal from '../components/AccommodationModal';
import StatusBadge from '../components/StatusBadge';
import { fmtMoney } from '../utils';
import campus from '../assets/iit-mandi-campus.jpg';
import '../styles/stay-preview.css';

/** On-site booking, used when no Google Form link is set. */
function Booking() {
  const { user } = useAuth();
  const flow = useRegisterFlow();
  const { data, error, reload } = useAsync(() => Promise.all([api.getAccommodationInfo(), api.getEvents(), user ? api.myAccommodationRegistrations() : []]), [user]);
  const current = data?.[2].find(r => r.status !== 'rejected');
  const book = () => flow.start({ id: 'stay' }, '/accommodations?register=stay');
  useResumeRegistration(!!(user && data), () => { if (!current) book(); });

  if (error) return <p>Booking details could not load. <button type="button" onClick={reload}>Try again</button></p>;
  if (!data) return <p role="status">Loading booking details…</p>;
  const [info, events] = data;
  return <>
    {current ? <p>{current.targetName} <StatusBadge status={current.status} /><br /><Link to="/qrs">View check-in status</Link></p> : <>
      <p>{fmtMoney(info.pricePerDay)} per person per day.</p>
      <button type="button" className="btn-slash" onClick={book}>Book accommodation</button>
    </>}
    {flow.target && <AccommodationModal maxDays={info.maxDays} pricePerDay={info.pricePerDay} events={events} onClose={flow.close} onSuccess={reload} />}
  </>;
}

export default function StayPreview() {
  const fest = useFestival();
  const formUrl = fest.data?.accommodationFormUrl;

  return <section className="stay-preview" aria-labelledby="stay-title">
    <header className="stay-cover">
      <img width="984" height="465" fetchPriority="high" src={fest.data?.heroImageUrl || campus} alt="" />
      <div><p>{[fest.data?.name, fest.data?.venue].filter(Boolean).join(" · ")}</p><h1 id="stay-title">Accommodations</h1></div>
    </header>
    <div className="stay-columns" style={{gridTemplateColumns:"1fr"}}>
      <aside className="stay-card">
        <h2>Accommodation registration</h2>
        {!fest.data && fest.loading ? <p role="status">Checking registration…</p>
          : fest.error ? <p>Registration details could not load. <button type="button" onClick={fest.reload}>Try again</button></p>
          : formUrl ? <a className="btn-slash" href={formUrl} target="_blank" rel="noreferrer">Open registration form</a>
          : fest.data?.accommodationOpen ? <Booking />
          : <strong className="stay-status">Registration opening soon</strong>}
      </aside>
    </div>
  </section>;
}
