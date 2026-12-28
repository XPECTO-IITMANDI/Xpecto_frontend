import { FestivalProvider, useFestival } from './context/FestivalContext';
import PageSections from './components/PageSections';
import { Suspense, useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router';
import FestivalFooter from './components/FestivalFooter';
import SiteHeader from './components/SiteHeader';
import Loader from './components/Loader';
import ErrorBoundary from './components/ErrorBoundary';
import { CloudProvider } from './context/CloudContext';
import { MotionContext, useMotionPreference } from './context/MotionContext';
import { SkyProvider } from './context/SkyContext';
import { SoundProvider } from './context/SoundContext';
import { LiveProvider } from './context/LiveContext';
import { StoryProvider } from './context/StoryContext';
import { NextStop } from './components/Story';
import FestPreview from './components/FestPreview';
import AppRoutes from './routes';
import { festName } from './utils';

// A new page starts at the top, or at the section its address names. Links within a page are left to the browser.
function RouteScroll() {
  const { pathname, hash } = useLocation();
  useLayoutEffect(() => {
    const section = pathname === '/about' && !hash ? 'festival' : hash.slice(1);
    if (section) document.getElementById(section)?.scrollIntoView({ behavior: 'instant' });
    else window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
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
      '/gallery': ['Gallery | XPECTO', 'Photographs from past editions of the fest at IIT Mandi.'],
      '/events': ['Events | XPECTO', 'Explore competitions and events at XPECTO, the techfest of IIT Mandi.'],
      '/results': ['Results | XPECTO', 'See who won at XPECTO, the techfest of IIT Mandi, and how the colleges compare.'],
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
    const title = baseTitle.replace('XPECTO', () => festName(fest));
    const description = baseDescription.replace('XPECTO', () => festName(fest));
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
  }, [pathname, fest]);

  return null;
}

export default function App() {
  const location = useLocation();
  const motion = useMotionPreference();
  return (
    <FestivalProvider><MotionContext.Provider value={motion}><SkyProvider><LiveProvider><SoundProvider><StoryProvider><CloudProvider><div className="app-shell">
      <Seo pathname={location.pathname} />
      <RouteScroll />
      <a className="skip-link" href="#main">Skip to content</a>
      <FestPreview />
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<Loader />}><AppRoutes location={location} /></Suspense>
          {!location.pathname.startsWith('/admin') && <PageSections pathname={location.pathname} />}
          <NextStop pathname={location.pathname} />
        </ErrorBoundary>
      </main>
      <FestivalFooter />
    </div></CloudProvider></StoryProvider></SoundProvider></LiveProvider></SkyProvider></MotionContext.Provider></FestivalProvider>
  );
}
