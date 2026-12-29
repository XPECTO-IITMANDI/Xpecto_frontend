import { useId } from 'react';
import { useMotion } from '../context/MotionContext';
import { useSound } from '../context/SoundContext';

const Choice = ({ on, onChange, children }) => <button type="button" role="switch" aria-checked={on} className="comfort-choice" onClick={() => onChange(!on)}><i aria-hidden="true" />{children}</button>;

/** How lively the site is: movement, fine pictures and volume. Every choice is kept for next time. */
export default function Comfort() {
  const { playing, sharp, choose } = useMotion();
  const { on, volume, setVolume } = useSound();
  const title = useId();
  return <div className="comfort" role="group" aria-labelledby={title}>
    <b id={title}>Comfort</b>
    <Choice on={playing} onChange={yes => choose('motion', yes ? 'full' : 'calm')}>Movement</Choice>
    {/* Phones always get the pictures that suit them. */}
    {Math.min(screen.width, screen.height) >= 700 && <Choice on={sharp} onChange={yes => choose('picture', yes ? 'sharp' : 'light')}>Fine details</Choice>}
    <label className="comfort-volume">Volume <input type="range" min="0" max="100" step="5" value={on ? Math.round(volume * 100) : 0} onChange={event => setVolume(event.target.value / 100)} /></label>
  </div>;
}
