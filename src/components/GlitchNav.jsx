import { useFestival } from '../context/FestivalContext';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { accessibleDestinations } from '../galaxy/destinations';
import Icon from '../galaxy/Icon';

export default function GlitchNav({ staticView = false }) {
  const { data: fest } = useFestival();
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  const trigger = useRef(null);
  const { pathname } = useLocation();
  const { user, isAdmin } = useAuth();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const outside = e => { if (!menu.current?.contains(e.target)) setOpen(false); };
    const escape = e => {
      if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return <header className="bd-header">
    <div className="bd-header-inner">
      <Link className="bd-brand" to="/" aria-label="Return home" onClick={() => setOpen(false)}>
        <Icon name="brand" size={34} /><span>{fest?.name || "XPECTO"}</span>
      </Link>
      <nav className="bd-nav" aria-label="Main navigation">
        <NavLink end to="/about">About us</NavLink>
        <NavLink to="/events">Events</NavLink>
        <NavLink to="/workshops">Workshops</NavLink>
        <NavLink to="/pronites">Pronites</NavLink>
        <NavLink to="/accommodations">Accommodations</NavLink>
        <NavLink to="/gallery">Gallery</NavLink>
        <NavLink to="/sponsors">Sponsors</NavLink>
      </nav>
      <div className="bd-header-actions">
        <div className="bd-menu-wrap" ref={menu}>
          {staticView ? <a className="bd-menu-trigger" href="#chart" aria-label="Destinations"><Icon name="grid" size={16}/><span>Destinations</span></a> : <button ref={trigger} aria-label="Destinations" type="button" className="bd-menu-trigger" aria-expanded={open} aria-controls="dest-menu" onClick={() => setOpen(!open)}>
            <Icon name="grid" size={16}/><span className="menu-full-label">Destinations</span><span className="menu-short-label">Menu</span>
          </button>}
          {open && <nav id="dest-menu" className="bd-menu" aria-label="All destinations">
            <NavLink to="/" end onClick={() => setOpen(false)}>Home</NavLink>
            {accessibleDestinations(user, isAdmin).map(d => <NavLink key={d.id} to={d.path} style={{ '--menu-dot': d.color }} onClick={() => setOpen(false)}>{d.section}</NavLink>)}
          </nav>}
        </div>
        <Link className="bd-login" to={user ? '/profile' : '/auth'}><Icon name="pilot" size={16}/>{user ? 'My profile' : 'Sign in'}</Link>
      </div>
    </div>
  </header>;
}
