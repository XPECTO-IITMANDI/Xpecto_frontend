import '../styles/qrs.css';
import DestinationPage from '../components/DestinationPage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import QrCamera from '../components/QrCamera';
import Icon from '../galaxy/Icon';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import useAsync from '../hooks/useAsync';
import ErrorState from '../components/ErrorState';
import StatusBadge from '../components/StatusBadge';
import { KIND_LABELS, MEALS, capitalize, fmtDate, fmtTime } from '../utils';

const when = at => `${fmtDate(at)}, ${fmtTime(at)}`;

/** What has been used so far. Mess counts today's meals; everything else is used once. */
function Usage({ item, today }) {
  if (item.kind !== 'mess') {
    const used = item.checkIns[0];
    return <p className="qr-usage">{used ? `Checked in ${when(used.at)}` : 'Not checked in yet'}</p>;
  }
  if (!today) return <p className="qr-usage">Breakfast, lunch and dinner every day</p>;
  return <ul className="qr-meals" aria-label="Today's meals">{MEALS.map(meal => {
    const used = item.checkIns.find(c => c.day === today && c.meal === meal);
    return <li key={meal} data-used={!!used}>{capitalize(meal)}<small>{used ? `Checked in ${fmtTime(used.at)}` : 'Not yet'}</small></li>;
  })}</ul>;
}

/** The code inside an organiser's QR, which is a link to this page. */
function readCode(text) {
  try { return new URL(text).searchParams.get('code') || text; } catch { return text; }
}

/** The screen a participant shows to the team. The running timer gives away old screenshots. */
function Receipt({ result, name }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const secs = Math.max(0, Math.floor((now - new Date(result.at)) / 1000));
  const ago = secs < 60 ? `${secs} sec` : secs < 3600 ? `${Math.floor(secs / 60)} min ${secs % 60} sec` : `${Math.floor(secs / 3600)} hr ${Math.floor(secs / 60) % 60} min ${secs % 60} sec`;
  return <div className="scan-receipt" data-bad={!!result.bad}>
    <p role="alert">{result.text}</p>
    <strong>{name}</strong>
    <span className="scan-time">{fmtTime(result.at)}</span>
    <span>{fmtDate(result.at)}</span>
    <span>Scanned {ago} ago</span>
    <small>Show this screen to the team.</small>
  </div>;
}

export default function Qrs() {
  const { user, loading } = useAuth();
  const [params, setParams] = useSearchParams();
  const fromLink = params.get('code') || '';
  const handled = useRef('');
  const [camera, setCamera] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const mine = useAsync(() => user ? api.myCheckIns() : Promise.resolve(null), [user]);
  const { reload } = mine;

  const checkIn = useCallback(async code => {
    setBusy(true); setResult(null);
    try {
      const { alreadyUsed, name, checkIn: c } = await api.checkIn(code);
      const what = c.meal ? `${name}, ${c.meal}` : name;
      setResult({ bad: alreadyUsed, text: alreadyUsed ? `Already checked in: ${what}` : `Checked in: ${what}`, at: c.at });
      reload();
    } catch (x) {
      setResult({ bad: true, text: x.message });
    } finally { setBusy(false); }
  }, [reload]);

  // Opened by scanning with the phone's own camera app. The code is used once, then dropped from the address.
  useEffect(() => {
    if (!user || !fromLink || handled.current === fromLink) return;
    handled.current = fromLink;
    checkIn(fromLink);
    setParams({}, { replace: true });
  }, [user, fromLink, checkIn, setParams]);

  return (
    <DestinationPage world="qrs" compact>
      {loading ? <div className="skeleton" aria-label="Loading" style={{ height: 120 }} /> : !user ? (
        <div className="qr-sign-in">
          <Icon name="grid" size={28} />
          <p>{fromLink ? 'Sign in to finish checking in.' : 'Sign in to check in by scanning the QR at the desk.'}</p>
          <Link className="btn-slash" to="/auth" state={{ from: fromLink ? `/qrs?${params}` : '/qrs' }}>Sign in</Link>
        </div>
      ) : <>
        <section className="qr-pass" aria-labelledby="scan-title">
          <div>
            <h2 id="scan-title">Scan to check in</h2>
            <p>Scan the printed QR at your event, stay or meal, then show your screen to the team. You can also use your phone's camera app.</p>
            {busy && <p role="status">Checking in…</p>}
            {result && (result.at ? <Receipt result={result} name={user.name} />
              : <p className="desk-notice" data-bad="true" role="alert">{result.text}</p>)}
            {camera ? <QrCamera onClose={() => setCamera(false)} onCode={text => { setCamera(false); checkIn(readCode(text)); }} />
              : <button type="button" className="btn-slash" disabled={busy} onClick={() => { setResult(null); setCamera(true); }}>Scan QR</button>}
          </div>
        </section>

        <h2 className="sec-title">My registrations</h2>
        {mine.error ? <ErrorState message={mine.error.message} onRetry={reload} />
          : !mine.data ? <div className="skeleton" style={{ height: 180 }} />
          : mine.data.items.length === 0 ? (
            <div className="empty-note"><p>You haven't registered for anything yet.</p><Link to="/events" className="btn-slash">Browse events</Link></div>
          ) : <div className="qr-grid">
            {mine.data.items.map(item => (
              <article className="qr-card" key={item.id}>
                <p className="qr-kind">{KIND_LABELS[item.kind] || item.kind}</p>
                <h3>{item.name}</h3>
                {item.teamName && <p className="muted">Team {item.teamName}. One scan from this account checks in the whole team.</p>}
                <StatusBadge status={item.status} />
                {item.status === 'approved' ? <Usage item={item} today={mine.data.today} />
                  : <p className="muted">You can check in once the team approves this registration.</p>}
              </article>
            ))}
          </div>}
      </>}
    </DestinationPage>
  );
}
