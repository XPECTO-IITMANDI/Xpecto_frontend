import DestinationPage from '../components/DestinationPage';
import { useState } from 'react';
import { Link } from 'react-router';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useFestival } from '../context/FestivalContext';
import useAsync from '../hooks/useAsync';
import useRegisterFlow from '../hooks/useRegisterFlow';
import useResumeRegistration from '../hooks/useResumeRegistration';
import PaymentModal from '../components/PaymentModal';
import MessList from '../components/MessList';
import ErrorState from '../components/ErrorState';
import { fmtMoney, sameId } from '../utils';
import { orDrawn } from '../lib/photo';

export default function Mess() {
  const { user } = useAuth();
  const fest = useFestival();
  const opts = useAsync(api.getMessOptions, []);
  const mine = useAsync(() => user ? api.myMessRegistrations() : Promise.resolve([]), [user]);
  const [selected, setSelected] = useState('');
  const flow = useRegisterFlow();
  const chosen = opts.data?.find(o => sameId(o.id, selected));
  const current = mine.data?.find(r => r.status !== 'rejected');
  const open = fest.data?.messOpen === true;
  const pay = o => flow.start({ id: o.id, name: o.name, amount: o.price }, `/mess?register=${o.id}`);

  // Back from login: preselect the option and reopen the form.
  useResumeRegistration(!!(user && opts.data && mine.data && fest.data), id => {
    const option = opts.data.find(o => sameId(o.id, id));
    if (!option) return;
    setSelected(option.id);
    if (open && !current) pay(option);
  });

  return (
    <DestinationPage world="mess">
      {opts.error || fest.error ? <ErrorState message={(opts.error || fest.error).message} onRetry={() => { opts.reload(); fest.reload(); }} /> : !opts.data || fest.loading ? (
        <div className="card-grid" aria-busy="true">{[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 200 }} />)}</div>
      ) : current ? <p className="panel">You're registered for {current.messName}. Once approved, <Link to="/qrs">scan the QR at the mess</Link> for each meal.</p>
      : !open || opts.data.length === 0 ? <p className="panel empty-note">Mess registration is not open yet.</p> : (
        <>
          <p>One registration covers breakfast, lunch and dinner on every fest day.</p>
          <div className="mess-grid" role="radiogroup" aria-label="Choose a mess">
            {opts.data.map(o => (
              <button key={o.id} role="radio" aria-checked={sameId(selected, o.id)} className="mess-option" onClick={() => setSelected(o.id)}>
                <img key={o.imageUrl} src={o.imageUrl || '/village/mess.webp'} alt="" loading="lazy" decoding="async" data-photo={!!o.imageUrl} onError={orDrawn(o.imageUrl && '/village/mess.webp')} />
                <span><b>{o.name}</b><span>{o.description}</span><strong>{o.price ? fmtMoney(o.price) : 'Free'}</strong></span>
              </button>
            ))}
          </div>
          <p className="form-end"><button className="btn" disabled={!chosen || (user && !mine.data)} onClick={() => pay(chosen)}>{chosen ? `Register for ${chosen.name}` : 'Select a mess to continue'}</button></p>
        </>
      )}

      {user && <>
        <h2 className="section-title">My mess registrations</h2>
        {mine.error ? <ErrorState message={mine.error.message} onRetry={mine.reload} />
          : !mine.data ? <div className="skeleton" style={{ height: 90 }} /> : mine.data.length === 0 ? <p>No mess registrations yet.</p> : <MessList items={mine.data} />}
      </>}

      {flow.target && <PaymentModal kind="mess" target={flow.target} onClose={flow.close} onSuccess={mine.reload} />}
    </DestinationPage>
  );
}
