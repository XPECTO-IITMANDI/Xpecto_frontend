/** Campus map helpers shared by the participant map and the admin Places tab. */

// The campus (IIT Mandi, North Campus) when no places have been added yet.
export const CAMPUS_CENTER = [31.7775, 76.988];

export const PLACE_CATEGORIES = ['Academic', 'Auditorium / hall', 'Hostel', 'Mess / food', 'Sports', 'Medical', 'Gate / parking', 'Help desk', 'Other'];

const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * The place a venue text refers to: the place whose name or alias appears in it as whole words.
 * The longest match wins, so "LT 1" beats "LT" when both are places.
 */
export function findPlace(text, places) {
  const venue = ` ${norm(text)} `;
  if (venue.trim() === '') return null;
  let best = null, bestLength = 0;
  for (const place of places) {
    for (const name of [place.name, ...place.aliases]) {
      const key = norm(name);
      if (key && venue.includes(` ${key} `) && key.length > bestLength) { best = place; bestLength = key.length; }
    }
  }
  return best;
}

/** Walking directions in Google Maps, starting from wherever the phone is. */
export const directionsUrl = place => `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}&travelmode=walking`;

/** Everything that happens somewhere: events, workshops and pronites with their venues, plus messes. */
export function scheduleItems({ events = [], workshops = [], pronites = [], mess = [] }) {
  const sessions = (kind, list) => list.map(x => ({
    key: `${kind}:${x.id}`, kind, id: String(x.id), name: x.name || x.title, venue: x.venue,
    startTime: x.startTime, endTime: x.endTime, link: kind === 'event' ? `/events/${x.id}` : `/${kind}s`,
  }));
  return [
    ...sessions('event', events), ...sessions('workshop', workshops), ...sessions('pronite', pronites),
    ...mess.map(m => ({ key: `mess:${m.id}`, kind: 'mess', id: String(m.id), name: m.name, venue: m.name, link: '/mess' })),
  ];
}

export const byStart = (a, b) => (a.startTime || '9999').localeCompare(b.startTime || '9999');
