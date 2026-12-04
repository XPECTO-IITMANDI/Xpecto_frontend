import { useFestival } from '../context/FestivalContext';
import campus from '../assets/iit-mandi-campus.jpg';
import '../styles/stay-preview.css';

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
        {fest.loading ? <p role="status">Checking registration…</p>
          : fest.error ? <p>Registration details could not load. <button type="button" onClick={fest.reload}>Try again</button></p>
          : !formUrl ? <strong className="stay-status">Registration form coming soon</strong>
          : <a className="btn-slash" href={formUrl} target="_blank" rel="noreferrer">Open registration form</a>}
      </aside>
    </div>
  </section>;
}
