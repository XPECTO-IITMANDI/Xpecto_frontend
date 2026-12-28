// Every page is a building in the village. `at` is [x, z] on the ground: x runs right, z runs towards the viewer.
export const destinations = [
  { id: 'home', title: 'Campus Hall', section: 'About us', path: '/about', color: '#3f8fd0', at: [0, -3.5], blurb: 'Dates, notices and contacts' },
  { id: 'events', title: 'Arena', section: 'Events', path: '/events', color: '#e8483f', at: [-13.5, -1.5], blurb: 'Competitions and prizes' },
  { id: 'workshops', title: 'Workshop Yard', section: 'Workshops', path: '/workshops', color: '#14a89a', at: [12.2, -2.8], blurb: 'Hands-on sessions' },
  { id: 'pronites', title: 'Main Stage', section: 'Pronites', path: '/pronites', color: '#a144e8', at: [15.6, -13], blurb: 'Night shows and passes' },
  { id: 'qrs', title: 'Front Gate', section: 'Check in', path: '/qrs', color: '#3d7bf0', at: [0, 14], blurb: 'Scan the QR at the desk' },
  { id: 'accommodations', title: 'Campground', section: 'Accommodations', path: '/accommodations', color: '#7a5af0', at: [-7.4, -14.3], blurb: 'Book your stay' },
  { id: 'sponsors', title: 'Treasury', section: 'Sponsors', path: '/sponsors', color: '#e0a100', at: [18.9, 8], blurb: 'Who supports the fest' },
  { id: 'team', title: 'Team Castle', section: 'Team', path: '/team', color: '#2f8fdc', at: [-17.5, -13], blurb: 'Meet the organisers' },
  { id: 'ambassadors', title: 'Signal Tower', section: 'Campus Ambassador', path: '/campus-ambassador', color: '#e04a94', at: [-26, -3.6], blurb: 'Represent your college' },
  { id: 'account', title: 'Hero Altar', section: 'Sign in', path: '/auth', color: '#4ba51c', at: [-8.5, 8.5], blurb: 'Your account and registrations' },
  { id: 'gallery', title: 'Photo House', section: 'Gallery', path: '/gallery', color: '#e36a1c', at: [-19, 8], blurb: 'Photos from past editions' },
  { id: 'merchandise', title: 'Market', section: 'Merchandise', path: '/merchandise', color: '#0fa06c', at: [8.8, 8], blurb: 'Festival merchandise' },
  { id: 'mess', title: 'Kitchen', section: 'Mess', path: '/mess', color: '#d8641a', at: [6.2, -14.4], blurb: 'Meals during the fest' },
  { id: 'map', title: 'Lookout', section: 'Campus map', path: '/map', color: '#4a9c2d', at: [27.2, -5], blurb: 'Find your way around' },
  { id: 'admin', title: "Keeper's Tower", section: 'Admin', path: '/admin', color: '#c23a6b', at: [-26.2, -13.6], blurb: 'Manage the fest' },
];

export function accessibleDestinations(user, isAdmin) {
  return destinations.filter(d => d.id !== 'admin' || isAdmin).map(d =>
    d.id === 'account' && user ? { ...d, section: 'My profile', path: '/profile' } : d);
}
