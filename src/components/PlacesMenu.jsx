import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useStory } from '../context/StoryContext';
import { accessibleDestinations } from '../village/destinations';
import Comfort from './Comfort';
import { Gem } from './Story';

/** A button that opens the grid of every page. `children` is what the button shows. */
export default function PlacesMenu({ id, className, staticView, children }) {
  const { user, isAdmin } = useAuth();
  const { found } = useStory();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const menu = useRef(null), trigger = useRef(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const outside = e => { if (!menu.current?.contains(e.target)) setOpen(false); };
    const escape = e => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (staticView) return <a className={className} href="#places">{children}</a>;
  return <div className="places" ref={menu}>
    <button ref={trigger} type="button" className={className} aria-expanded={open} aria-controls={id} data-sound={open ? 'close' : 'open'} onClick={() => setOpen(!open)}>{children}</button>
    {open && <div id={id} className="panel places-menu"><nav aria-label="All places">
      {accessibleDestinations(user, isAdmin).map(d => <NavLink key={d.id} to={d.path} onClick={() => setOpen(false)}>
        <img src={`/village/small/${d.id}.webp`} alt="" width="64" height="64" loading="lazy" decoding="async" />{d.section}{found.includes(d.id) && <Gem size={20} />}</NavLink>)}
    </nav><Comfort /></div>}
  </div>;
}
