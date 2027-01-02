import { useFestival } from '../context/FestivalContext';
import { Link } from 'react-router';
import { contactGroups } from '../contacts';
import { festName } from '../utils';
import Comfort from './Comfort';
import FestTitle from './FestTitle';

export default function FestivalFooter({ staticView = false }) {
  const { data: fest } = useFestival();
  const groups = contactGroups(fest);
  const instagram = fest?.instagramLinks || [];
  return <footer className="site-footer">
    <div className="site-footer-inner">
      <div className="site-footer-top">
        <Link className="site-footer-logo" to="/"><FestTitle fest={fest} /></Link>
        {instagram.length > 0 && <section aria-label="Social media"><h2>Connect with us</h2>
          {instagram.map(link => <a key={link} href={link} target="_blank" rel="noreferrer">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.6" r=".9" fill="currentColor"/></svg>
            {link.replace(/^https:\/\/(www\.)?instagram\.com\//i, '').split(/[?#]/)[0].replace(/\/$/, '')}
          </a>)}
        </section>}
      </div>
      <div className="site-footer-columns">
        {fest?.tagline && <section><h2>About the festival</h2><p>{fest.tagline}</p></section>}
        {fest?.venue && <section><h2>Venue</h2><address>{fest.venue}</address></section>}
        {groups.map(({ label, email, phones }) => <section key={label}><h2>{label}</h2>
          {email && <a href={'mailto:' + email}>{email}</a>}
          {phones?.map(phone => <a key={phone} href={'tel:' + phone.replace(/[^+\d]/g, '')}>{phone}</a>)}
        </section>)}
      </div>
      {!staticView && <Comfort />}
      <div className="site-footer-bottom"><small>© {festName(fest)}</small>
        <nav aria-label="Footer navigation">{['Events', 'Gallery', 'Sponsors', 'Team'].map(label => <Link key={label} to={'/' + label.toLowerCase()}>{label}</Link>)}</nav>
      </div>
    </div>
  </footer>;
}
