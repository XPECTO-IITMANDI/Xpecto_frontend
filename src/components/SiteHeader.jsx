import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useFestival } from '../context/FestivalContext';
import { festName } from '../utils';
import FestTitle from './FestTitle';
import Icon from './Icon';
import PlacesMenu from './PlacesMenu';
import SkySwitch from './SkySwitch';
import SoundSwitch from './SoundSwitch';
import { SparkCount } from './Story';

/** The bar on every page. Over the village the game controls (VillageHud) stand in for it, so it stays away until you scroll past. */
export default function SiteHeader({ staticView = false }) {
  const { data: fest } = useFestival();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const home = pathname === '/' || pathname === '/about';
  const [overVillage, setOverVillage] = useState(true);
  useEffect(() => {
    const village = home && document.querySelector('.village-hero');
    if (!village) return;
    const sight = new IntersectionObserver(([entry]) => setOverVillage(entry.isIntersecting), { rootMargin: '-80px 0px 0px' });
    sight.observe(village);
    return () => sight.disconnect();
  }, [home]);

  const account = user ? { to: '/profile', label: 'My profile', short: 'Profile' } : { to: '/auth', label: 'Sign in', short: 'Sign in' };
  const tabs = [['/events', 'events', 'Events'], ['/workshops', 'workshops', 'Workshops'], ['/', 'home', 'Village'], ['/map', 'map', 'Map'], [account.to, 'account', account.short]];

  return <>
    <header className="site-header" data-away={(home && overVillage) || undefined}>
      <div className="site-header-inner">
        <Link className="site-brand" to="/" aria-label={`${festName(fest)}, home`}><Icon name="brand" size={38} /><span><FestTitle fest={fest} /></span></Link>
        <nav className="site-nav" aria-label="Main navigation">
          <NavLink to="/about">About us</NavLink>
          <NavLink to="/events">Events</NavLink>
          <NavLink to="/workshops">Workshops</NavLink>
          <NavLink to="/pronites">Pronites</NavLink>
          <NavLink to="/accommodations">Accommodations</NavLink>
          <NavLink to="/gallery">Gallery</NavLink>
          <NavLink to="/sponsors">Sponsors</NavLink>
        </nav>
        <div className="site-tools">
          <SparkCount />
          <SkySwitch />
          <SoundSwitch />
          <PlacesMenu id="places-menu" className="btn btn-blue btn-small" staticView={staticView}><Icon name="menu" size={16} />Places</PlacesMenu>
          <Link className="btn btn-small site-account" to={account.to}><Icon name="user" size={16} />{account.label}</Link>
        </div>
      </div>
    </header>
    <nav className="tab-bar" aria-label="Quick navigation">
      {tabs.map(([to, art, label]) => <NavLink key={to} to={to} end={to === '/'}><img src={`/village/small/${art}.webp`} alt="" width="48" height="48" decoding="async" /><span>{label}</span></NavLink>)}
    </nav>
  </>;
}
