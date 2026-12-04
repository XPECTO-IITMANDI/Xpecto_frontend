import { useEffect, useState } from 'react';

import { useMotion } from '../context/MotionContext';

export function useShowcase(count, blocked = false) {
  const [index, setIndex] = useState(0);
  const { playing } = useMotion();
  const [focused, setFocused] = useState(false);
  const active = Math.min(index, count - 1);
  function step(direction) {
    setIndex((active + direction + count) % count);
  }
  useEffect(() => {
    if (!playing || focused || blocked || count < 2) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex(i => (i + 1) % count);
    }, 5200);
    return () => clearInterval(timer);
  }, [count, playing, focused, blocked, active]);
  return {active, playing, step, region: {
    onFocusCapture: e => setFocused(e.target.matches(':focus-visible')),
    onBlurCapture: () => setFocused(false),
  }};
}

export function ShowcaseControls({ show, count, noun }) {
  if (count < 2) return null;
  return <div className="showcase-controls">
    <button type="button" aria-label={'Previous ' + noun} onClick={() => show.step(-1)}>‹</button>
    <span>{show.active + 1} / {count}</span>
    <button type="button" aria-label={'Next ' + noun} onClick={() => show.step(1)}>›</button>
  </div>;
}
