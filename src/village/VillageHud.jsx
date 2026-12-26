import { Link } from 'react-router';
import api from '../api';
import Avatar from '../components/Avatar';
import Icon from '../components/Icon';
import PlacesMenu from '../components/PlacesMenu';
import { useAuth } from '../context/AuthContext';
import { useFestival } from '../context/FestivalContext';
import useAsync from '../hooks/useAsync';
import { fmtMoney } from '../utils';

const Tile = ({ art, children }) => <><img src={`/village/${art}.webp`} alt="" width="72" height="72" decoding="async" /><span>{children}</span></>;

/** The game controls around the village: who you are, the fest in numbers, and the main buttons. */
export default function VillageHud({ staticView }) {
  const { user } = useAuth();
  const { data: fest } = useFestival();
  const { data: events } = useAsync(api.getEvents);
  const days = fest?.startDate ? Math.ceil((new Date(fest.startDate) - Date.now()) / 864e5) : 0;
  const prizes = events?.reduce((sum, event) => sum + (event.prizePool || 0), 0);
  const figures = [
    days > 0 && ['calendar', days, days === 1 ? 'day to go' : 'days to go', '#c25cf5'],
    prizes > 0 && ['coin', fmtMoney(prizes), 'in prizes', '#ffbf1f'],
    events?.length > 0 && ['trophy', events.length, events.length === 1 ? 'event' : 'events', '#56c1ff'],
  ].filter(Boolean);

  return <div className="hud">
    <Link className="hud-player" to={user ? '/profile' : '/auth'}>
      {user ? <Avatar name={user.name} photoUrl={user.photoUrl} /> : <Icon name="brand" size={58} />}
      <span><b>{user ? user.name : 'Sign in'}</b><small>{user ? 'My profile' : 'Join the fest'}</small></span>
    </Link>
    <div className="hud-title">
      <h1 id="village-title">{fest?.name || 'XPECTO'}</h1>
      {fest?.tagline && <p>{fest.tagline}</p>}
    </div>
    <ul className="hud-figures">{figures.map(([icon, value, label, fill]) =>
      <li key={label} style={{ '--fill': fill }}><b>{value}</b> <span>{label}</span><Icon name={icon} size={38} /></li>)}</ul>
    <div className="hud-left">
      <Link className="hud-tile hud-main" to="/events"><Tile art="cards/general">Events</Tile></Link>
      <a className="hud-tile" href="#festival"><Tile art="home">About</Tile></a>
    </div>
    <div className="hud-right">
      <Link className="hud-tile hud-wide" to="/map"><Tile art="map">Map</Tile></Link>
      <Link className="hud-tile hud-wide" to="/merchandise"><Tile art="merchandise">Merch</Tile></Link>
      <PlacesMenu id="village-places" className="hud-tile" staticView={staticView}><Tile art="team">Places</Tile></PlacesMenu>
    </div>
  </div>;
}
