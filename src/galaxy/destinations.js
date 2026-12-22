export const destinations = [
  { id: 'home', title: "Festival core", section: 'About us', path: '/about', kind: 'fracture', color: '#b29bff', position: [13, 6, -84], radius: 23 },
  { id: 'events', title: 'Event Horizon', section: 'Events', path: '/events', kind: 'belt', color: '#ffab78', position: [-63, -7, -41], radius: 12 },
  { id: 'workshops', title: 'Orbital Forge', section: 'Workshops', path: '/workshops', kind: 'station', color: '#75d9d4', position: [74, 12, -28], radius: 12 },
  { id: 'pronites', title: 'Nova Stage', section: 'Pronites', path: '/pronites', kind: 'planet', color: '#f58fb4', position: [66, 44, -124], radius: 12 },
  { id: 'qrs', title: 'Transit Gate', section: 'Check in', path: '/qrs', kind: 'portal', color: '#86b7ff', position: [118, -15, 47], radius: 11 },
  { id: 'accommodations', title: 'Campus Station', section: 'Accommodations', path: '/accommodations', kind: 'station', color: '#bba2ed', position: [104, 18, -104], radius: 10 },
  { id: 'sponsors', title: 'Alliance World', section: 'Sponsors', path: '/sponsors', kind: 'planet', color: '#e4c78b', position: [64, 27, 119], radius: 16 },
  { id: 'team', title: 'Crew Station', section: 'Team', path: '/team', kind: 'station', color: '#9dcce4', position: [-23, 4, 155], radius: 13 },
  { id: 'ambassadors', title: 'Signal Relay', section: 'Campus Ambassador', path: '/campus-ambassador', kind: 'portal', color: '#e49cd6', position: [-102, -17, 93], radius: 11 },
  { id: 'account', title: 'Pilot Terminal', section: 'Sign in', path: '/auth', kind: 'station', color: '#b0d7a4', position: [-141, 16, 14], radius: 10 },
  { id: 'gallery', title: 'Memory Orbit', section: 'Gallery', path: '/gallery', kind: 'planet', color: '#eab48c', position: [-96, 38, 4], radius: 10 },
  { id: 'merchandise', title: 'Outfit Station', section: 'Merchandise', path: '/merchandise', kind: 'station', color: '#a8d9cd', position: [-72, 12, -118], radius: 10 },
  { id: 'mess', title: 'Galley Station', section: 'Mess', path: '/mess', kind: 'station', color: '#f0c987', position: [-128, -10, -72], radius: 10 },
  { id: 'map', title: 'Star Chart', section: 'Campus map', path: '/map', kind: 'planet', color: '#8fd3a8', position: [158, 34, -38], radius: 11 },
  { id: 'admin', title: 'Mission Control', section: 'Admin', path: '/admin', kind: 'station', color: '#f6b5ce', position: [-9, 47, -179], radius: 12 },
];

export function accessibleDestinations(user, isAdmin) {
  return destinations.filter(d => d.id !== 'admin' || isAdmin).map(d =>
    d.id === 'account' && user ? { ...d, section: 'My profile', path: '/profile' } : d);
}
