import { FestivalProvider, useFestival } from './context/FestivalContext';
import PageSections from './components/PageSections';
import { Suspense, useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router';
import FestivalFooter from './components/FestivalFooter';
import GalaxyBackground from './components/GalaxyBackground';
import GlitchNav from './components/GlitchNav';
import Loader from './components/Loader';
import { MotionContext, useMotionPreference } from './context/MotionContext';
import AppRoutes from './routes';


function RouteScroll() {
  const { pathname, hash } = useLocation();
  useLayoutEffect(() => {
    const festival = (pathname === '/about' && !hash) || hash === '#festival';
    if (festival) {
      document.getElementById('festival')?.scrollIntoView({ behavior: 'instant' });
    } else if (!hash || hash === '#flight' || hash === '#enter') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname, hash]);
  return null;
}

function Seo({ pathname }) {
  const { data: fest } = useFestival();
  useEffect(() => {
    const pages = {
      '/merchandise': ['Merchandise | XPECTO', 'Explore festival merchandise.'],
      '/accommodations': ['Accommodations | XPECTO', 'Plan your stay at IIT Mandi and register for XPECTO accommodation.'],
      '/': ['XPECTO | Techfest of IIT Mandi', 'Discover XPECTO at IIT Mandi: competitions, workshops, events and fest registrations.'],
      '/about': ['About XPECTO | IIT Mandi', 'Learn about XPECTO, the annual techno-management fest of IIT Mandi.'],
      '/gallery': ['Gallery | XPECTO', 'Photographs from past editions of XPECTO at IIT Mandi.'],
      '/events': ['Events | XPECTO', 'Explore competitions and events at XPECTO, the techfest of IIT Mandi.'],
      '/workshops': ['Workshops | XPECTO', 'Discover workshops and hands-on learning sessions at XPECTO.'],
      '/pronites': ['Pronites | XPECTO', 'See the XPECTO pronite lineup at IIT Mandi and get your pass.'],
      '/mess': ['Mess | XPECTO', 'Register for meals at XPECTO, IIT Mandi.'],
      '/map': ['Campus map | XPECTO', 'Find your way around campus and see where your registered XPECTO events are.'],
      '/qrs': ['Check in | XPECTO', 'Scan the QR shown by the organisers to check in to your events, meals and stay at XPECTO.'],
      '/sponsors': ['Sponsors | XPECTO', 'Meet the sponsors supporting XPECTO at IIT Mandi.'],
      '/team': ['Team | XPECTO', 'Meet the team behind XPECTO at IIT Mandi.'],
      '/auth': ['Sign in | XPECTO', 'Sign in or create your XPECTO festival account.'],
      '/profile': ['My profile | XPECTO', 'Manage your festival profile and registrations.'],
      '/admin': ['Administration | XPECTO', 'XPECTO festival administration.'],
      '/campus-ambassador': ['Campus Ambassador | XPECTO', 'Become a XPECTO campus ambassador and represent IIT Mandi\'s techno-management fest.'],
    };
    const isEvent = pathname.startsWith('/events/');
    const isAdmin = pathname.split('/')[1] === 'admin';
    const [baseTitle, baseDescription] = isEvent
      ? ['Event details | XPECTO', 'Schedule, venue and registration details for this XPECTO event.']
      : pages[isAdmin ? '/admin' : pathname] || pages['/'];
    const title = baseTitle.replace('XPECTO', () => fest?.name || 'XPECTO');
    const description = baseDescription.replace('XPECTO', () => fest?.name || 'XPECTO');
    const privatePage = isAdmin || ['/profile', '/auth', '/qrs'].includes(pathname);
    const canonical = `https://www.xpecto.org${pathname === '/' ? '/' : pathname}`;

    document.title = title;
    document.head.querySelector('meta[name="description"]')?.setAttribute('content', description);
    document.head.querySelector('meta[name="robots"]')?.setAttribute('content', privatePage ? 'noindex, follow' : 'index, follow, max-image-preview:large');
    document.head.querySelector('meta[property="og:title"]')?.setAttribute('content', title);
    document.head.querySelector('meta[property="og:description"]')?.setAttribute('content', description);
    document.head.querySelector('meta[property="og:url"]')?.setAttribute('content', canonical);
    document.head.querySelector('meta[name="twitter:title"]')?.setAttribute('content', title);
    document.head.querySelector('meta[name="twitter:description"]')?.setAttribute('content', description);

    let canonicalLink = document.head.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonical);
  }, [pathname, fest?.name]);

  return null;
}

export default function App() {
  const location = useLocation();
  const motion = useMotionPreference();
  const galaxy = location.pathname === '/' || location.pathname === '/about';
  return (
    <FestivalProvider><MotionContext.Provider value={motion}><div data-motion={motion.playing ? "playing" : "paused"} className={galaxy ? 'app-shell galaxy-shell' : 'app-shell destination-shell'}>
      <GalaxyBackground disableAnimation={!motion.playing} mouseInteraction={motion.playing} className="festival-starfield" aria-hidden="true" layers={3} dpr={0.65}
        density={0.95} saturation={0.45} rotationSpeed={0.035} starSpeed={0.24}
        glowIntensity={0.32} repulsionStrength={0.25} clickWarp={false} intro={false} />
      {!galaxy && <div className="dimension-depth" aria-hidden="true">{[0,1,2].map(n => <i key={n}><b /><b /><b /><b /></i>)}</div>}
      <Seo pathname={location.pathname} />
      <RouteScroll />
      <a className="skip-link" href="#main">Skip to content</a>
      <GlitchNav />
      <main id="main" tabIndex={-1}>
        <Suspense fallback={location.state?.arrivalColor ? <div aria-label="Entering destination" role="status" className="planet-arrival-cover" style={{'--entry-color':location.state.arrivalColor}} /> : <Loader />}><AppRoutes location={location} />
          {location.state?.arrivalColor && <div key={location.key} aria-hidden="true" className="planet-reveal" style={{'--entry-color':location.state.arrivalColor}} />}</Suspense>
        {!location.pathname.startsWith('/admin') && <PageSections pathname={location.pathname} />}
      </main>
      <FestivalFooter />
    </div></MotionContext.Provider></FestivalProvider>
  );
}
