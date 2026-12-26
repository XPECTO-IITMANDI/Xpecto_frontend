import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { Toaster } from 'react-hot-toast';

import { AuthProvider } from './context/AuthContext';
import App from './App';
import { destinationModules } from './destinationModules';
import './styles/theme.css';
import './styles/layout.css';
import './styles/village.css';
import './styles/pages.css';

// Start fetching the requested route before React mounts.
destinationModules[window.location.pathname]?.().catch(() => {});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster position="top-center" containerStyle={{ top: 84 }} toastOptions={{ className: 'toast' }} />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
