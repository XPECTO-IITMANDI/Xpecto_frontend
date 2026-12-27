const HOUR = 36e5;
/** The building in the village that stands for each kind of session. */
export const BUILDING = { event: 'events', workshop: 'workshops', pronite: 'pronites' };

/** When something starts and ends, in milliseconds. Without an end time it counts as two hours long. */
export function span({ startTime, endTime }) {
  const from = Date.parse(startTime), till = Date.parse(endTime);
  return { from, till: till > from ? till : from + 2 * HOUR };
}
/** Whether its end time has passed. Without one, nobody can say. */
export const isOver = (entry, now) => !!entry.endTime && now >= span(entry).till;
export const isLive = ({ from, till }, now) => from <= now && now < till;

/** Events, workshops and pronites with a start time, in order. */
export function schedule({ events, workshops, pronites }) {
  const item = (kind, entry, name, to) => ({ kind, id: entry.id, name, venue: entry.venue, start: entry.startTime, to, champions: kind === 'event' ? champions(entry) : '', ...span(entry) });
  return [
    ...(events || []).map(e => item('event', e, e.name, `/events/${e.id}`)),
    ...(workshops || []).map(w => item('workshop', w, w.title, '/workshops')),
    ...(pronites || []).map(p => item('pronite', p, p.title, '/pronites')),
  ].filter(i => i.from).sort((a, b) => a.from - b.from);
}

/** Who came first: 'Team A', or 'Team A and Team B' when they tied. */
export const champions = ({ winners }) => winners.filter(w => w.place === 1).map(w => w.name).join(' and ');
export const withResults = events => (events || []).filter(e => e.winners.length).sort((a, b) => b.resultsAt.localeCompare(a.resultsAt));

/** Colleges by first places, then second, then third, as in an Olympic medal table. Level colleges share a rank. */
export function medalTable(events) {
  const table = new Map();
  for (const { winners } of events || []) for (const { place, college } of winners) {
    if (!college || !place) continue;
    // "IIT Mandi" and "iit-mandi" are one college.
    const key = college.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    const row = table.get(key) || table.set(key, { college, medals: [0, 0, 0] }).get(key);
    row.medals[place - 1]++;
  }
  const better = (a, b) => b.medals.map((n, i) => n - a.medals[i]).find(Boolean) || 0;
  const rows = [...table.values()].sort((a, b) => better(a, b) || a.college.localeCompare(b.college));
  rows.forEach((row, i) => { row.rank = i && !better(rows[i - 1], row) ? rows[i - 1].rank : i + 1; });
  return rows;
}
