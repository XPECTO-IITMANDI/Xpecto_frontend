import '../../styles/qrs.css';
import { useEffect, useState } from 'react';
import api from '../../api';
import { useFestival } from '../../context/FestivalContext';
import useAsync from '../../hooks/useAsync';
import ErrorState from '../../components/ErrorState';
import { KIND_LABELS, MEALS, capitalize, festName, fmtTime } from '../../utils';
import { slugify, useAdminError } from './util';

const REFRESH_MS = 4000;
const saved = key => { try { return localStorage.getItem(key) || ''; } catch { return ''; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* Optional preference. */ } };

async function loadChoices() {
  const [events, workshops, pronites, mess] = await Promise.all([api.getEvents(), api.getWorkshops(), api.getPronites(), api.getMessOptions()]);
  const group = (kind, list) => ({ kind, options: list.map(x => ({ value: `${kind}:${x.id}`, label: x.name || x.title })) });
  return [group('mess', mess), group('event', events), group('workshop', workshops), group('pronite', pronites),
    { kind: 'accommodation', options: [{ value: 'accommodation:', label: 'Accommodation' }] }].filter(g => g.options.length);
}

/** Saves an A4 page (150 dpi) with the QR, what it is for and what to do. */
async function downloadPoster({ qrUrl, title, kind, file, fest }) {
  const qr = new Image();
  qr.src = qrUrl;
  await qr.decode();
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1240; canvas.height = 1754;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, 1240, 1754);
  c.fillStyle = '#000'; c.textAlign = 'center';
  // Shrinks long names until they fit on one line.
  const line = (text, y, size, weight = 400) => {
    do c.font = `${weight} ${size}px Arial, sans-serif`; while (c.measureText(text).width > 1100 && --size > 24);
    c.fillText(text, 620, y, 1100);
  };
  line(kind, 170, 48);
  line(title, 270, 88, 700);
  c.imageSmoothingEnabled = false;
  c.drawImage(qr, 145, 340, 950, 950);
  line('Scan to check in', 1400, 72, 700);
  line('1. Scan with your phone camera and sign in to ' + fest + '.', 1490, 38);
  line('2. Show the screen with your name and scan time to the team.', 1555, 38);
  const blob = await new Promise(done => canvas.toBlob(done, 'image/png'));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `xpecto-checkin-${file}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

/** One printable QR, with the people who have just checked in. */
function Station({ value, meal }) {
  const [live, setLive] = useState(null);
  const [problem, setProblem] = useState('');
  const [round, setRound] = useState(0);
  const fail = useAdminError();
  const { data: fest } = useFestival();
  const mess = value.startsWith('mess:');

  useEffect(() => {
    let timer, stopped = false;
    const refresh = async () => {
      const split = value.indexOf(':');
      try {
        const next = await api.admin.checkInStation({ kind: value.slice(0, split), target: value.slice(split + 1), ...(mess && { meal }) });
        if (stopped) return;
        setLive(next); setProblem('');
      } catch (x) {
        if (stopped) return;
        setProblem(x.message || 'Could not load the QR.');
        if (['UNAUTHENTICATED', 'FORBIDDEN'].includes(x.code)) return fail(x);
      }
      timer = setTimeout(refresh, REFRESH_MS);
    };
    refresh();
    return () => { stopped = true; clearTimeout(timer); };
  }, [value, meal, mess, round, fail]);

  const undo = async c => {
    if (!window.confirm(`Undo the check-in for ${c.name || 'this person'}? They can then scan again.`)) return;
    try { await api.admin.undoCheckIn(c.id); setRound(n => n + 1); } catch (x) { fail(x); }
  };

  if (problem && !live) return <p className="desk-notice" data-bad="true" role="alert">{problem} Retrying…</p>;
  if (!live) return <div className="skeleton" aria-label="Loading QR" style={{ height: 320 }} />;
  const title = mess ? `${live.name}: ${capitalize(meal)}` : live.name;
  const kind = value.slice(0, value.indexOf(':'));
  const local = /\/\/(localhost|127\.|0\.0\.0\.0)/.test(live.site);
  const download = () => downloadPoster({ qrUrl: live.qrUrl, title, kind: KIND_LABELS[kind], file: slugify(`${kind} ${title}`), fest: festName(fest) })
    .catch(() => fail(new Error('Could not create the download. Please try again.')));
  return <section className="station" aria-label="Check-in QR">
    <div className="station-code">
      <h3>{title}</h3>
      <img src={live.qrUrl} alt={`Check-in QR for ${title}`} />
      {local ? <p className="desk-notice" data-bad="true" role="alert">Don't print this yet. It opens {live.site}, which won't work on phones. Set CORS_ORIGIN on the server to the real site address first.</p>
        : <p className="muted">Opens {live.site}</p>}
      <button type="button" className="btn" onClick={download}>Download to print</button>
    </div>
    <div className="station-log" aria-live="polite">
      <h3>{live.count} checked in{mess && ' today'}</h3>
      {problem && <p role="alert">Not updating: {problem}</p>}
      {live.recent.length === 0 ? <p className="muted">Nobody has scanned yet.</p> : <ul>
        {live.recent.map(c => <li key={c.id}><span><b>{c.name || 'Account deleted'}</b><br /><small>{fmtTime(c.at)}</small></span>
          <button type="button" className="link-btn danger" onClick={() => undo(c)}>Undo</button></li>)}
      </ul>}
    </div>
  </section>;
}

export default function StationTab() {
  const choices = useAsync(loadChoices);
  const [picked, setPicked] = useState(() => saved('xpecto-station'));
  const [meal, setMeal] = useState(() => MEALS.includes(saved('xpecto-desk-meal')) ? saved('xpecto-desk-meal') : MEALS[0]);
  if (choices.error) return <ErrorState message={choices.error.message} onRetry={choices.reload} />;
  if (!choices.data) return <div className="skeleton" style={{ height: 120 }} />;
  const value = choices.data.some(g => g.options.some(o => o.value === picked)) ? picked : '';
  return (
    <div className="desk">
      <h2>Check-in QR</h2>
      <p className="muted">Download a QR, print it and give it to the team at that desk. Participants scan it, then show their phone with their name and scan time. Each mess needs one QR per meal; the same print works every day.</p>
      <div className="station-pick">
        <label>Checking in for <select value={value} onChange={e => { setPicked(e.target.value); save('xpecto-station', e.target.value); }}>
          <option value="">Choose…</option>
          {choices.data.map(g => <optgroup key={g.kind} label={KIND_LABELS[g.kind]}>{g.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>)}
        </select></label>
        {value.startsWith('mess:') && <label>Meal <select value={meal} onChange={e => { setMeal(e.target.value); save('xpecto-desk-meal', e.target.value); }}>{MEALS.map(m => <option key={m} value={m}>{capitalize(m)}</option>)}</select></label>}
      </div>
      {value && <Station key={`${value}/${meal}`} value={value} meal={meal} />}
    </div>
  );
}
