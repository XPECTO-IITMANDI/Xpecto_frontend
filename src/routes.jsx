import { destinationModules } from './destinationModules';
import { lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';

// Route-level code splitting
import Village from './village/Village';

const Gallery = lazy(destinationModules['/gallery']);
const Merchandise = lazy(destinationModules['/merchandise']);
const Events = lazy(destinationModules['/events']);
const EventDetail = lazy(() => import('./pages/EventDetail'));
const Results = lazy(() => import('./pages/Results'));
const Workshops = lazy(destinationModules['/workshops']);
const Qrs = lazy(destinationModules['/qrs']);
const CampusMapPage = lazy(destinationModules['/map']);
const Pronites = lazy(destinationModules['/pronites']);
const Mess = lazy(destinationModules['/mess']);
const Accommodations = lazy(destinationModules['/accommodations']);
const Auth = lazy(destinationModules['/auth']);
const Sponsors = lazy(destinationModules['/sponsors']);
const Team = lazy(destinationModules['/team']);
const CampusAmbassador = lazy(destinationModules['/campus-ambassador']);
const Profile = lazy(destinationModules['/profile']);
const Admin = lazy(destinationModules['/admin']);

export default function AppRoutes({ location }) {
  return (
    <Routes location={location}>
      <Route path="/" element={<Village />} />
      <Route path="/about" element={<Village />} />
      <Route path="/gallery" element={<Gallery />} />
      <Route path="/merchandise" element={<Merchandise />} />
      <Route path="/events" element={<Events />} />
      <Route path="/events/:id" element={<EventDetail />} />
      <Route path="/results" element={<Results />} />
      <Route path="/workshops" element={<Workshops />} />
      <Route path="/qrs" element={<Qrs />} />
      <Route path="/map" element={<CampusMapPage />} />
      <Route path="/pronites" element={<Pronites />} />
      <Route path="/mess" element={<Mess />} />
      <Route path="/accommodations" element={<Accommodations />} />
      <Route path="/preview/accommodations" element={<Navigate to="/accommodations" replace />} />
      <Route path="/accommodation" element={<Navigate to="/accommodations" replace />} />
      <Route path="/sponsors" element={<Sponsors />} />
      <Route path="/team" element={<Team />} />
      <Route path="/campus-ambassador" element={<CampusAmbassador />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/me" element={<Navigate to="/profile" replace />} />
      <Route path="/admin/*" element={<AdminRoute><Admin /></AdminRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
