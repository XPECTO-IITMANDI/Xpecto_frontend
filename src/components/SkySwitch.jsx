import { useSky } from '../context/SkyContext';
import { useSound } from '../context/SoundContext';

/** Turns day into night on the island, and across the site. */
export default function SkySwitch({ className = '' }) {
  const { night, toggle } = useSky();
  const { play } = useSound();
  return <button type="button" role="switch" aria-checked={night} aria-label="Night" title={night ? 'Switch to day' : 'Switch to night'} className={`sky-switch ${className}`} data-sound="none" onClick={() => { toggle(); play(night ? 'day' : 'night', { duck: 1.4 }); }}>
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="#fff">
      <path d="M3 17a4 4 0 0 1 .7-7.9A6 6 0 0 1 15 8.4 4.4 4.4 0 0 1 17 17z" />
    </svg>
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="#ffe27a">
      <path d="m8 4 1 2.6L11.6 8 9 9.2 8 12 7 9.2 4.4 8 7 6.6zM17 12l.8 2 2 .9-2 .9-.8 2-.8-2-2-.9 2-.9z" />
    </svg>
    <i><svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="#7f94d6"><circle cx="8.5" cy="9" r="2.6" /><circle cx="15.5" cy="14.5" r="3.2" /><circle cx="15" cy="7" r="1.4" /></svg></i>
  </button>;
}
