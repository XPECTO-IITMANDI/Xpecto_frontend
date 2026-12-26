import DestinationPage from '../components/DestinationPage';
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import useAsync from '../hooks/useAsync';
import Avatar from '../components/Avatar';
import { ALLOWED } from '../components/ImageUpload';
import StatusBadge from '../components/StatusBadge';
import MessList from '../components/MessList';
import ErrorState from '../components/ErrorState';
import { shrinkPhoto } from '../lib/photo';
import { capitalize, fmtDate, fmtMoney } from '../utils';

const DETAILS = [['Name', 'name'], ['Email', 'email'], ['Phone', 'phone'], ['Institution State', 'state'], ['Institution', 'college']];

/** The user's photo, with a button to add or change it. */
function ProfilePhoto() {
  const { user, savePhoto } = useAuth();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async e => {
    const file = e.target.files[0];
    e.target.value = ''; // so the same file can be picked again
    if (!file) return;
    setBusy(true);
    try { await savePhoto(await shrinkPhoto(file)); toast.success('Photo saved'); }
    catch (x) { toast.error(x.message); }
    finally { setBusy(false); }
  };
  return <div className="profile-photo">
    <Avatar name={user.name} photoUrl={user.photoUrl} />
    <div>
      <button type="button" className="btn" disabled={busy} onClick={() => input.current.click()}>{busy ? 'Saving…' : user.photoUrl ? 'Change photo' : 'Add your photo'}</button>
      <input ref={input} type="file" accept={ALLOWED.join(',')} hidden onChange={pick} />
      <p className="muted">Use a clear photo of your face. The organisers use it to recognise you at check-in.</p>
    </div>
  </div>;
}

function RegGroup({ title, items }) {
  if (!items.length) return null;
  return (
    <>
      <h2 className="section-title">{title}</h2>
      <ul className="reg-list">
        {items.map(r => (
          <li key={r.id} className="reg-row">
            <div>
              <h3>{r.targetName}</h3>
              <p className="muted">{fmtDate(r.createdAt)}{r.teamName && ` · Team ${r.teamName}`}</p>
            </div>
            <StatusBadge status={r.status} />
          </li>
        ))}
      </ul>
    </>
  );
}

function Payments({ rows }) {
  const sum = status => rows.filter(p => p.status === status).reduce((t, p) => t + p.amount, 0);
  return (
    <>
      <h2 className="section-title">Payments</h2>
      {rows.length === 0 ? <p className="panel empty-note">No payments made yet.</p> : (
        <div className="panel">
          <div className="pay-summary">
            <div><span className="muted">Confirmed</span><b>{fmtMoney(sum('approved'))}</b></div>
            <div><span className="muted">Awaiting verification</span><b>{fmtMoney(sum('pending'))}</b></div>
            {sum('rejected') > 0 && <div><span className="muted">Rejected</span><b>{fmtMoney(sum('rejected'))}</b></div>}
          </div>
          <div className="table-wrap">
            <table className="admin-table pay-table">
              <thead><tr><th>For</th><th>Date</th><th>Amount</th><th>Transaction ID</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map(p => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{fmtDate(p.createdAt)}</td>
                    <td>{fmtMoney(p.amount)}</td>
                    <td className="txn">{p.transactionId}</td>
                    <td><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

/** Signed-in user's profile: account details, registrations, payments, and logout at the bottom. */
export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const { data, error, reload } = useAsync(() => Promise.all([api.myRegistrations(), api.myMessRegistrations(), api.myAccommodationRegistrations()]), []);

  const signOut = async () => {
    setLeaving(true);
    navigate('/', { replace: true });
    try { await logout(); toast.success('Logged out'); }
    catch { toast.error('Could not reach the server to end your session. Please try again.'); }
  };

  const regs = data ? data[0] : [], mess = data ? data[1] : [], stay = data ? data[2] : [];
  const events = regs.filter(r => r.kind === 'event'), pronites = regs.filter(r => r.kind === 'pronite'), workshops = regs.filter(r => r.kind === 'workshop');
  const payments = [
    ...regs.map(r => ({ id: r.id, name: r.targetName, createdAt: r.createdAt, amount: r.amount, transactionId: r.transactionId, status: r.status })),
    ...stay.map(r => ({ id: r.id, name: r.targetName || 'Accommodation', createdAt: r.createdAt, amount: r.amount, transactionId: r.transactionId, status: r.status })),
    ...mess.map(r => ({ id: r.id, name: r.messName || `${capitalize(r.messOption)} Mess`, createdAt: r.createdAt, amount: r.amount, transactionId: r.transactionId, status: r.status })),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return (
    <DestinationPage world="account" title="My profile">

      <div className="panel">
        <ProfilePhoto />
        <dl className="profile-details">
          {DETAILS.map(([label, key]) => <div key={key}><dt>{label}</dt><dd>{user[key] || '—'}</dd></div>)}
          {user.role === 'admin' && <div><dt>Role</dt><dd>Admin · <Link to="/admin">Open admin panel</Link></dd></div>}
        </dl>
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : !data ? (
        <div aria-busy="true"><div className="skeleton" style={{ height: 90, marginTop: 24 }} /><div className="skeleton" style={{ height: 90, marginTop: 12 }} /></div>
      ) : (
        <>
          {regs.length + mess.length + stay.length === 0 && <div className="panel empty-note"><p>You haven't registered for anything yet.</p><Link to="/events" className="btn">Browse events</Link></div>}
          <p><Link to="/qrs" className="btn btn-gold">Scan to check in</Link></p>
          <RegGroup title="Pronites" items={pronites} />
          <RegGroup title="Events" items={events} />
          <RegGroup title="Workshops" items={workshops} />
          <RegGroup title="Accommodation" items={stay} />
          {mess.length > 0 && <><h2 className="section-title">Mess</h2><MessList items={mess} /></>}
          <Payments rows={payments} />
        </>
      )}

      <div className="profile-logout">
        <button type="button" className="btn danger" onClick={signOut} disabled={leaving}>{leaving ? 'Logging out…' : 'Logout'}</button>
      </div>
    </DestinationPage>
  );
}
