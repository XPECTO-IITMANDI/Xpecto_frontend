import { Link } from 'react-router';
import api from '../api';
import Avatar from '../components/Avatar';
import FestTitle from '../components/FestTitle';
import Icon from '../components/Icon';
import PlacesMenu from '../components/PlacesMenu';
import SkySwitch from '../components/SkySwitch';
import { useAuth } from '../context/AuthContext';
import { useFestival } from '../context/FestivalContext';
import useAsync from '../hooks/useAsync';
import { festivalDates, fmtMoney } from '../utils';

const Tile = ({ art, children }) => <><img src={`/village/${art}.webp`} alt="" width="72" height="72" decoding="async" /><span>{children}</span></>;
const count = (n, word) => n > 0 && `${n} ${word}${n === 1 ? '' : 's'}`;

/** The game controls around the village: who you are, when the fest is, and the main buttons. */
export default function VillageHud({ staticView }) {
  const { user } = useAuth();
  const { data: fest } = useFestival();
  const { data: events } = useAsync(api.getEvents);
  const days = fest?.startDate ? Math.ceil((new Date(fest.startDate) - Date.now()) / 864e5) : 0;
  const prizes = events?.reduce((sum, event) => sum + (event.prizePool || 0), 0);
  const offer = [count(events?.length, 'event'), prizes > 0 && `${fmtMoney(prizes)} in prizes`].filter(Boolean).join(' · ');
  const when = festivalDates(fest?.startDate, fest?.endDate);

  return <div className="hud">
    <Link className="hud-player" to={user ? '/profile' : '/auth'}>
      {user ? <Avatar name={user.name} photoUrl={user.photoUrl} /> : <Icon name="brand" size={58} />}
      <span><b>{user ? user.name : 'Sign in'}</b><small>{user ? 'My profile' : 'Join the fest'}</small></span>
    </Link>
    <div className="hud-title">
      <h1 id="village-title"><FestTitle fest={fest} /></h1>
      {fest?.tagline && <p>{fest.tagline}</p>}
    </div>
    <div className="hud-sky">
      {when && <p className="hud-when"><Icon name="calendar" size={36} /><span>{when}{days > 0 && <small><b>{days}</b> {days === 1 ? 'day' : 'days'} to go</small>}</span></p>}
      <SkySwitch />
    </div>
    <div className="hud-left">
      <Link className="hud-main" to="/events">
        <img src="/village/cards/general.webp" alt="" width="104" height="104" decoding="async" />
        <span><b>Browse events</b>{offer && <small>{offer}</small>}</span>
      </Link>
      <a className="hud-tile hud-wide" href="#festival"><Tile art="home">About</Tile></a>
    </div>
    <div className="hud-right">
      <Link className="hud-tile hud-wide" to="/map"><Tile art="map">Map</Tile></Link>
      <Link className="hud-tile hud-wide" to="/merchandise"><Tile art="merchandise">Merch</Tile></Link>
      <PlacesMenu id="village-places" className="hud-tile" staticView={staticView}><Tile art="team">Places</Tile></PlacesMenu>
    </div>
  </div>;
}
