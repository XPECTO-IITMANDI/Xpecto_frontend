import { Link } from 'react-router';
import api from '../api';
import useAsync from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import DestinationPage from '../components/DestinationPage';
import ErrorState from '../components/ErrorState';
import '../styles/merchandise.css';

export default function Merchandise() {
  const { data, error, loading, reload } = useAsync(api.getMerchandise);
  const { isAdmin } = useAuth();
  return <DestinationPage world="merchandise" compact>
    {isAdmin && <Link to="/admin?tab=merchandise">Manage merchandise</Link>}
    {error ? <ErrorState message={error.message} onRetry={reload} /> :
      <div className="merch-catalog" aria-busy={loading}>
        {loading ? <p role="status">Loading merchandise…</p> : Object.keys(data || {}).length === 0
          ? <p>No merchandise has been published yet.</p>
          : <div className="merch-pair">{Object.entries(data).map(([id, item]) => <article className="merch-card" key={id}>
              {item.imageUrl && <div className="merch-photo"><img src={item.imageUrl} alt={item.name} /></div>}
              <div className="merch-caption"><h3>{item.name}</h3>{item.description && <p>{item.description}</p>}</div>
            </article>)}</div>}
      </div>}
  </DestinationPage>;
}
