import { Link } from 'react-router';
import api from '../api';
import useAsync from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import DestinationPage from '../components/DestinationPage';
import ErrorState from '../components/ErrorState';
import '../styles/cards.css';
import { orDrawn } from '../lib/photo';

export default function Merchandise() {
  const { data, error, loading, reload } = useAsync(api.getMerchandise);
  const { isAdmin } = useAuth();
  return <DestinationPage world="merchandise">
    {isAdmin && <p><Link className="btn btn-blue btn-small" to="/admin?tab=merchandise">Manage merchandise</Link></p>}
    {error ? <ErrorState message={error.message} onRetry={reload} /> :
      <div aria-busy={loading}>
        {loading ? <p role="status">Loading merchandise…</p> : Object.keys(data || {}).length === 0
          ? <p className="panel empty-note">No merchandise has been published yet.</p>
          : <div className="card-grid">{Object.entries(data).map(([id, item]) => <article className="card" key={id}>
              <div className="card-art" data-photo={!!item.imageUrl}><img key={item.imageUrl} src={item.imageUrl || '/village/merchandise.webp'} alt={item.imageUrl ? item.name : ''} loading="lazy" decoding="async" onError={orDrawn(item.imageUrl && '/village/merchandise.webp')} /></div>
              <div className="card-info">
                <h3 className="card-name">{item.name}</h3>
                {item.description && <div className="card-body"><p>{item.description}</p></div>}
              </div>
            </article>)}</div>}
      </div>}
  </DestinationPage>;
}
