import '../../styles/qrs.css';
import { useCallback, useState } from 'react';
import api from '../../api';
import StatusBadge from '../../components/StatusBadge';
import { KIND_LABELS, MEALS, capitalize, fmtDate, fmtTime } from '../../utils';
import { useAdminError } from './util';

const when = c => `${fmtDate(c.at)}, ${fmtTime(c.at)}`;

function Item({ item, today, meal, busy, onCheckIn, onUndo }) {
  const mess = item.kind === 'mess';
  const used = mess ? item.checkIns.find(c => c.day === today && c.meal === meal) : item.checkIns[0];
  const approved = item.status === 'approved';
  return <li className="manga-panel desk-item" data-state={!approved ? 'blocked' : used ? 'used' : 'ready'}>
    <div>
      <p className="qr-kind">{KIND_LABELS[item.kind] || item.kind}</p>
      <h3>{item.name}</h3>
      {item.teamName && <p>Team {item.teamName}</p>}
      {item.teamMembers.length > 0 && <p>{item.teamMembers.join(', ')}</p>}
      {item.visitDays > 0 && <p>{item.visitDays} day(s)</p>}
      <p className="muted"><small>{item.amount > 0 && item.transactionId && `Txn ${item.transactionId} · `}₹{item.amount}</small></p>
    </div>
    <div className="desk-action">
      {!approved ? <><StatusBadge status={item.status} />
        <p>{item.status === 'pending' ? 'Not valid: payment is still awaiting approval.' : `Not valid${item.rejectionReason ? `: ${item.rejectionReason}` : '.'}`}</p></>
        : used ? <><p className="desk-used"><b>Already used</b>{mess && ` for ${meal}`}<br />{when(used)}<br /><small>by {used.by}</small></p>
          <button type="button" className="link-btn danger" disabled={busy} onClick={() => onUndo(used)}>Undo</button></>
        : <button type="button" className="btn-slash" disabled={busy} onClick={() => onCheckIn(item)}>{mess ? `Use ${meal}` : 'Check in'}</button>}
    </div>
  </li>;
}

function savedMeal() {
  try { const meal = localStorage.getItem('xpecto-desk-meal'); if (MEALS.includes(meal)) return meal; } catch { /* Storage is optional. */ }
  return MEALS[0];
}

/** Backup for people who can't scan: find them by email or registration ID and check them in by hand. */
export default function VerifyTab() {
  const [code, setCode] = useState('');
  const [meal, setMeal] = useState(savedMeal);
  const [found, setFound] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const fail = useAdminError();

  const lookUp = useCallback(async value => {
    if (!value.trim()) return;
    setBusy(true); setFound(null); setNotice(null);
    try {
      setFound({ code: value, ...await api.admin.verify(value) });
    } catch (x) {
      if (x.status === 404) setNotice({ bad: true, text: 'No registration or account found.' }); else fail(x);
    } finally { setBusy(false); }
  }, [fail]);

  const act = async work => {
    setBusy(true); setNotice(null);
    try {
      setNotice(await work());
      setFound({ code: found.code, ...await api.admin.verify(found.code) });
    } catch (x) { fail(x); } finally { setBusy(false); }
  };
  const checkIn = item => act(async () => {
    const { alreadyUsed, checkIn: c } = await api.admin.checkIn(item.id, item.kind === 'mess' ? meal : undefined);
    const what = item.kind === 'mess' ? `${item.name}, ${meal}` : item.name;
    return alreadyUsed ? { bad: true, text: `ALREADY USED: ${what}, ${when(c)}` } : { text: `Checked in: ${what}` };
  });
  const undo = used => {
    if (window.confirm('Undo this check-in? They can then check in again.')) act(async () => { await api.admin.undoCheckIn(used.id); return { text: 'Check-in undone' }; });
  };
  const chooseMeal = value => {
    setMeal(value); setNotice(null);
    try { localStorage.setItem('xpecto-desk-meal', value); } catch { /* Optional preference. */ }
  };

  return (
    <div className="desk">
      <h2>Desk verification</h2>
      <p className="muted">For people who can't scan the check-in QR, such as with a dead phone. Find them, then check in what they are here for.</p>
      <label className="desk-meal">Meal being served <select value={meal} onChange={e => chooseMeal(e.target.value)}>{MEALS.map(m => <option key={m} value={m}>{capitalize(m)}</option>)}</select></label>

      <form onSubmit={e => { e.preventDefault(); lookUp(code); }} className="desk-manual">
        <label htmlFor="desk-code">Account email or registration ID</label>
        <input id="desk-code" value={code} onChange={e => setCode(e.target.value)} autoComplete="off" />
        <button className="btn-slash" disabled={busy || !code.trim()}>{busy ? 'Checking…' : 'Look up'}</button>
      </form>

      {notice && <p className="desk-notice" data-bad={!!notice.bad} role="alert">{notice.text}</p>}
      {found && <section aria-label="Participant">
        <h3 className="desk-person">{found.user?.name || 'Account deleted'}</h3>
        {found.user && <p>{[found.user.college, found.user.email, found.user.phone].filter(Boolean).join(' · ')}<br /><small className="muted">Check the name against the participant's ID card.</small></p>}
        {found.items.length === 0 ? <p>This person has no registrations.</p> : <ul className="desk-items">
          {found.items.map(item => <Item key={item.id} item={item} today={found.today} meal={meal} busy={busy} onCheckIn={checkIn} onUndo={undo} />)}
        </ul>}
      </section>}
    </div>
  );
}
