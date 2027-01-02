import { Link } from 'react-router';
import Avatar from '../components/Avatar';
import FestTitle from '../components/FestTitle';
import Icon from '../components/Icon';
import PlacesMenu from '../components/PlacesMenu';
import SkySwitch from '../components/SkySwitch';
import SoundSwitch from '../components/SoundSwitch';
import { Barfi, Progress } from '../components/Story';
import { useAuth } from '../context/AuthContext';
import { useFestival } from '../context/FestivalContext';
import { useLive } from '../context/LiveContext';
import { useStory } from '../context/StoryContext';
import { chapters, nextChapter } from '../story';
import { festivalDates, fmtMoney, istDay, istDayCount } from '../utils';
import LiveBoard from './LiveBoard';

const Tile = ({ art, children }) => <><img src={`/village/small/${art}.webp`} alt="" width="72" height="72" decoding="async" /><span>{children}</span></>;
const count = (n, word) => n > 0 && `${n} ${word}${n === 1 ? '' : 's'}`;

/** The game controls around the village: who you are, when the fest is, and the main buttons. */
export default function VillageHud({ staticView, hidden, onTour }) {
  const { user } = useAuth();
  const { data: fest } = useFestival();
  const { events, now } = useLive();
  const { found, complete } = useStory(), next = nextChapter(found);
  // Whole days on the calendar, so the morning of the first day already counts as day 1.
  const first = istDay(fest?.startDate), today = istDay(now), last = istDay(fest?.endDate) || first;
  const days = first > today ? istDayCount(now, fest.startDate) - 1 : 0;
  const during = first && today >= first && today <= last;
  const prizes = events?.reduce((sum, event) => sum + (event.prizePool || 0), 0);
  const offer = [count(events?.length, 'event'), prizes > 0 && `${fmtMoney(prizes)} in prizes`].filter(Boolean).join(' · ');
  const when = festivalDates(fest?.startDate, fest?.endDate);

  // `inert` keeps the keyboard out of controls that have moved off the screen.
  return <div className="hud" inert={!!hidden}>
    <Link className="hud-player" to={user ? '/profile' : '/auth'}>
      {user ? <Avatar name={user.name} photoUrl={user.photoUrl} /> : <Icon name="brand" size={58} />}
      <span><b>{user ? user.name : 'Sign in'}</b><small>{user ? 'My profile' : 'Join the fest'}</small></span>
    </Link>
    <a className="hud-quest" href="#places" data-done={complete || undefined}>
      <Barfi size={92} />
      <span><b>{complete ? 'The lamp is lit!' : found.length ? `Next: ${next.place.section}` : 'The great lamp is out'}</b>
        <small>{complete ? `You found all ${chapters.length} sparks` : found.length ? `${found.length} of ${chapters.length} sparks found` : `Help Barfi find ${chapters.length} sparks`}</small><Progress found={found} /></span>
    </a>
    <div className="hud-title" data-meter="">
      <h1 id="village-title"><FestTitle fest={fest} /></h1>
      {fest?.tagline && <p>{fest.tagline}</p>}
    </div>
    <div className="hud-sky">
      {when && <p className="hud-when"><Icon name="calendar" size={36} /><span>{when}{days > 0 && <small><b>{days}</b> {days === 1 ? 'day' : 'days'} to go</small>}
        {during && <small>Day <b>{istDayCount(fest.startDate, now)}</b> of {istDayCount(fest.startDate, fest.endDate || fest.startDate)}</small>}</span></p>}
      <SkySwitch />
      <SoundSwitch />
    </div>
    <div className="hud-left">
      <Link className="hud-main" to="/events">
        <img src="/village/small/general.webp" alt="" width="104" height="104" decoding="async" />
        <span><b>Browse events</b>{offer && <small>{offer}</small>}</span>
      </Link>
      <a className="hud-tile hud-wide" href="#festival"><Tile art="home">About</Tile></a>
      {!staticView && <button type="button" className="hud-tile hud-wide hud-tour" onClick={onTour}><Tile art="gallery">Tour</Tile></button>}
      {!staticView && <LiveBoard />}
    </div>
    <div className="hud-right">
      <Link className="hud-tile hud-wide" to="/map"><Tile art="map">Map</Tile></Link>
      <Link className="hud-tile hud-wide" to="/merchandise"><Tile art="merchandise">Merch</Tile></Link>
      <PlacesMenu id="village-places" className="hud-tile" staticView={staticView}><Tile art="team">Places</Tile></PlacesMenu>
    </div>
  </div>;
}
