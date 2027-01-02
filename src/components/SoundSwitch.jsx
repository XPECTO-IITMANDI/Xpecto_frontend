import { useSound } from '../context/SoundContext';

/** Turns the music and the sound effects on or off. */
export default function SoundSwitch() {
  const { on, toggle } = useSound();
  return <button type="button" role="switch" aria-checked={on} aria-label="Sound" title={on ? 'Turn sound off' : 'Turn sound on'} className="sound-switch" data-on={on || undefined} data-meter="" onClick={toggle}>
    <svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 9.2v5.6h3.4l5 4.2V5L6.9 9.2z" fill="#fff" />
      {on ? <><path className="wave-near" d="M15.6 9a4.2 4.2 0 0 1 0 6" /><path className="wave-far" d="M18.2 6.3a8 8 0 0 1 0 11.4" /></> : <path d="m16 9.5 5 5m0-5-5 5" />}
    </svg>
  </button>;
}
