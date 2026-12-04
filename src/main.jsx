import { lazy, Suspense, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { Toaster } from 'react-hot-toast';

import { AuthProvider } from './context/AuthContext';
import App from './App';
import { destinationModules } from './destinationModules';
import './styles/anime.css';
import './styles/animations.css';
import './styles/redesign.css';
import './styles/neura.css';
import './styles/spacetime.css';
import './styles/accommodation.css';
import './styles/galaxy.css';
import './styles/orbit.css';

const GlyphBackground = lazy(() => import('./components/GlyphBackground'));

// Start fetching the requested route before React mounts the navigation.
destinationModules[window.location.pathname]?.().catch(() => {});

const intro = document.getElementById('dimension-intro');
if (intro?.open && intro.hasAttribute('data-animate')) {
  import('./galaxy/introFlight').then(({ mountIntroFlight }) => {
    if (!intro.open) return;
    const stop = mountIntroFlight(intro.querySelector('canvas'), {
      startedAt: Number(intro.dataset.startedAt), durationMs: Number(intro.dataset.durationMs),
    });
    intro.addEventListener('close', stop, { once:true });
  }).catch(() => { /* The CSS flight remains visible while the arena prepares. */ });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Suspense fallback={null}><GlyphBackground glowColor="#5596ae" shapeColor="#92eafa" /></Suspense>
        <Toaster position="top-right" toastOptions={{ style: { background: '#120e22', color: '#fff', border: '1px solid #19e6ff' } }} />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
