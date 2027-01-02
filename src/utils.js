export const fmtDate = iso => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '';
export const fmtTime = iso => iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '';
export const fmtMoney = n => '₹' + Number(n || 0).toLocaleString('en-IN');
export const dayMon = iso => iso ? { d: new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', timeZone: 'Asia/Kolkata' }), m: new Date(iso).toLocaleDateString('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' }).toUpperCase() } : { d: '--', m: '' };

const festDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
/** '20–22 Feb 2027' */
export function festivalDates(start, end) {
  if (!start) return '';
  const first = new Date(start), last = new Date(end);
  if (!end || !(last >= first) || !festDate.formatRange) return [fmtDate(start), fmtDate(end)].filter(Boolean).join(' – ');
  return festDate.formatRange(first, last);
}
/**
 * The fest with its year: 'XPECTO 2027'. The year follows the start date set in Admin, so next year's fest needs no
 * change here. A name that already has a year in it ('XPECTO 2027', "XPECTO '27") stays as it is.
 */
export function festName(fest) {
  const name = fest?.name || 'XPECTO', year = fest?.startDate ? istDay(fest.startDate).slice(0, 4) : '2027';
  return /\d{2}/.test(name) ? name : `${name} ${year}`;
}
/** The calendar day in India, as '2027-02-20'. */
export const istDay = iso => iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) : '';
/** 'Sat, 20 Feb' from '2027-02-20' */
export const fmtDay = day => new Date(day + 'T12:00:00+05:30').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });

export const KIND_LABELS = { event: 'Event', workshop: 'Workshop', pronite: 'Pronite', mess: 'Mess', accommodation: 'Accommodation' };
export const MEALS = ['breakfast', 'lunch', 'dinner'];

export const sameId = (a, b) => a != null && b != null && String(a) === String(b);
export const capitalize = s => s ? s[0].toUpperCase() + s.slice(1) : '';

export const TEAM_ROLE_OPTIONS = [
  'Hospitality',
  'WebDev',
  'Sponsorship',
  'Planning and Management',
  'PMC',
  'Decor',
  'Design',
  'Media and Content',
  'Convenor',
  'Co-Convenor',
  'Finance Secretary',
  'Technical Secretary',
  'Security',
  'Publicity',
  'Member',
  'Other',
];

export const TEAM_ROLE_ORDER = [
  'Convenor',
  'Co-Convenor',
  'Finance Secretary',
  'Technical Secretary',
  'WebDev',
  'Web-Dev Team',
  'Sponsorship',
  'Sponsorship Team',
  'Publicity',
  'Publicity Team',
  'Security',
  'Security Team',
  'Hospitality',
  'Hospitality Team',
  'Media and Content',
  'Media and Content Team',
  'Design',
  'Design Team',
  'Decor',
  'Decor Team',
  'Planning and Management',
  'Planning and Management Team',
  'PMC',
  'PMC Team',
  'Team Head',
  'Member',
  'Other',
];

export const SPONSOR_TIER_ORDER = ['Title', 'Diamond', 'Gold', 'Silver', 'Bronze', 'Partner', 'Other'];

export const compareByPreferredOrder = (order, a, b) => {
  const rank = value => order.findIndex(item => item.toLowerCase() === value.toLowerCase());
  const aRank = rank(a);
  const bRank = rank(b);
  if (aRank < 0) return bRank < 0 ? a.localeCompare(b) : 1;
  if (bRank < 0) return -1;
  return aRank - bRank;
};

export const canonical = (value, options, fallback) => {
  const key = String(value ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  return options.find(o => o.toLowerCase().replace(/[\s_-]+/g, '') === key) ?? fallback;
};

export const istDayCount = (startIso, endIso) => {
  const day = iso => Date.parse(new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }));
  const n = Math.round((day(endIso) - day(startIso)) / 864e5) + 1;
  return Number.isFinite(n) ? Math.max(1, n) : 1;
};
