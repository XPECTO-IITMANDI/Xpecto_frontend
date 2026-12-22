import api from '../api';
import DestinationPage from '../components/DestinationPage';
import ErrorState from '../components/ErrorState';
import SessionList from '../components/SessionList';
import { useFestival } from '../context/FestivalContext';

export default function Pronites() {
  const fest = useFestival();
  return (
    <DestinationPage world="pronites">
      {fest.error ? <ErrorState message={fest.error.message} onRetry={fest.reload} />
        : !fest.data && fest.loading ? <div className="skeleton" aria-label="Loading pronites" style={{ height: 280 }} />
        : <SessionList kind="pronite" path="/pronites" load={api.getPronites} heading="Lineup" unit="night" open={fest.data?.pronitesOpen === true}
          empty="The pronite lineup will be announced soon." />}
    </DestinationPage>
  );
}
