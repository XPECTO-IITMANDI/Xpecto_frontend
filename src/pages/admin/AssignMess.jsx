import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api';
import useAsync from '../../hooks/useAsync';
import ErrorState from '../../components/ErrorState';
import { useAdminError } from './util';

/** Puts a participant in a mess without payment proof. The registration is approved straight away. */
export default function AssignMess() {
  const options = useAsync(api.getMessOptions, []);
  const fail = useAdminError();
  const [email, setEmail] = useState('');
  const [mess, setMess] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState('');

  const submit = async event => {
    event.preventDefault();
    if (!email.trim() || !mess) { toast.error('Enter the participant\'s email and choose a mess.'); return; }
    setBusy(true); setSaved('');
    try {
      const result = await api.admin.assignMess(email.trim(), mess);
      const name = options.data.find(o => String(o.id) === mess)?.name || 'the mess';
      setSaved(`${result.participantName || result.participantEmail} is now in ${name}.`);
      setEmail('');
      toast.success('Mess assigned');
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <h2>Assign mess</h2>
      <p className="muted">The participant needs an account. The mess is approved straight away, with no payment proof. Each person can have one mess; reject their current one under Mess Regs to change it.</p>
      {options.error ? <ErrorState message={options.error.message} onRetry={options.reload} /> : !options.data ? (
        <div className="skeleton" style={{ height: 100 }} />
      ) : options.data.length === 0 ? (
        <p>No mess options yet. Add them under Mess Options first.</p>
      ) : (
        <form className="manga-panel" onSubmit={submit}>
          <div className="field"><label htmlFor="mess-email">Participant email</label>
            <input id="mess-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
          <div className="field"><label htmlFor="mess-option">Mess</label>
            <select id="mess-option" required value={mess} onChange={e => setMess(e.target.value)}>
              <option value="">Choose a mess</option>
              {options.data.map(o => <option key={o.id} value={String(o.id)}>{o.name}</option>)}
            </select></div>
          <button className="btn-slash" disabled={busy}>{busy ? 'Assigning…' : 'Assign mess'}</button>
          {saved && <p role="status">{saved}</p>}
        </form>
      )}
    </section>
  );
}
