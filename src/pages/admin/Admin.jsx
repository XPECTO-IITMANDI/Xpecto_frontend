import DestinationPage from '../../components/DestinationPage';
import { useSearchParams } from 'react-router';
import api from '../../api';
import CrudTab from './CrudTab';
import SingleForm from './SingleForm';
import MerchandiseTab from './MerchandiseTab';
import RegTable from './RegTable';
import ResultsTab from './ResultsTab';
import RegisterPerson from './RegisterPerson';
import AdminsTab from './AdminsTab';
import VerifyTab from './VerifyTab';
import StationTab from './StationTab';
import AmbassadorsTab from './AmbassadorsTab';
import ParticipantsTab from './ParticipantsTab';
import PlacesTab from './PlacesTab';
import { slugify } from './util';
import { SPONSOR_TIER_ORDER, TEAM_ROLE_OPTIONS } from '../../utils';

const T = (path, label, type = 'text', extra = {}) => ({ path, label, type, ...extra });

const EXTERNAL_LINK = 'External registration link (leave empty to register on this site; external sign-ups cannot check in by QR)';
const FEST = [T('name', 'Fest name', 'text', { required: true }), T('tagline', 'Tagline'), T('startDate', 'Start', 'datetime'), T('endDate', 'End', 'datetime'), T('venue', 'Venue'),
  T('aboutHtml', 'About content', 'rich'), T('heroImageUrl', 'Hero image', 'image', { hint: 'Recommended: 1600 x 760 px (landscape).' }), T('contactEmail', 'General enquiries email', 'email'), T('contactPhone', 'General enquiries phone'),
  T('sponsorship.email', 'Sponsorship email', 'email', { placeholder: 'sponsorship@example.org' }),
  T('sponsorship.phones', 'Sponsorship phone numbers (one per line)', 'lines', { placeholder: 'One sponsorship number per line' }),
  T('publicity.email', 'Publicity email', 'email', { placeholder: 'publicity@example.org' }),
  T('publicity.phones', 'Publicity phone numbers (one per line)', 'lines', { placeholder: 'One publicity number per line' }),
  T('additionalPhones', 'Additional contact numbers (one per line)', 'lines'),
  T('instagramLinks', 'Instagram links (one full URL per line)', 'lines'),
  T('mapUrl', 'Full campus map URL', 'url'), T('mapEmbedUrl', 'Embeddable campus map URL', 'url'),
  T('trailerUrl', 'Gallery trailer (YouTube link)', 'url'), T('accommodationFormUrl', 'Accommodation Google Form responder link (leave empty to use booking on this site)', 'url'),
  T('accommodationOpen', 'Accommodation booking open on this site (used when there is no Google Form link)', 'checkbox'), T('messOpen', 'Mess registration open (set the mess prices first)', 'checkbox'),
  T('pronitesOpen', 'Pronite registration open (the lineup is visible either way)', 'checkbox')];
const EVENT = [T('name', 'Name', 'text', { required: true }), T('category', 'Category', 'text', { required: true }), T('description', 'Description', 'textarea'), T('rules', 'Rules', 'textarea'), T('imageUrl', 'Image', 'image', { hint: 'Recommended: 1200 x 675 px (16:9 landscape).' }),
  T('startTime', 'Starts', 'datetime'), T('endTime', 'Ends', 'datetime'), T('venue', 'Venue'), T('prizePool', 'Prize pool (₹)', 'number'), T('prizeBreakdown', '', 'prizes'), T('registrationFee', 'Fee (₹)', 'number'),
  T('teamSize.min', 'Team size min', 'number'), T('teamSize.max', 'Team size max', 'number'), T('registrationUrl', EXTERNAL_LINK, 'url'), T('registrationOpen', 'Registration open', 'checkbox'), T('contact.name', 'Event POC name'), T('contact.phone', 'Event POC phone')];
const WORKSHOP = [T('title', 'Title', 'text', { required: true }), T('description', 'Description', 'textarea'), T('registrationUrl', EXTERNAL_LINK, 'url'), T('imageUrl', 'Image', 'image', { hint: 'Recommended: 1600 x 820 px (landscape).' }), T('speaker', 'Speaker'), T('startTime', 'Starts', 'datetime'), T('endTime', 'Ends', 'datetime'),
  T('venue', 'Venue'), T('fee', 'Fee (₹)', 'number'), T('seatsTotal', 'Total seats', 'number'), T('seatsLeft', 'Seats left', 'number')];
const PRONITE = [T('title', 'Name (e.g. Pronite Day 1)', 'text', { required: true }), T('speaker', 'Artist'), T('description', 'Description', 'textarea'), T('registrationUrl', EXTERNAL_LINK, 'url'), T('imageUrl', 'Poster', 'image', { hint: 'Recommended: 1600 x 820 px (landscape).' }), T('startTime', 'Starts', 'datetime'), T('endTime', 'Ends', 'datetime'),
  T('venue', 'Venue'), T('fee', 'Pass price (₹, 0 for free)', 'number'), T('seatsTotal', 'Total passes', 'number'), T('seatsLeft', 'Passes left', 'number')];
// Registrations change the seat count, so only send it when it was edited here.
const keepSeats = (body, before) => before && before.seatsLeft === body.seatsLeft ? { ...body, seatsLeft: undefined } : body;
const TEAM = [T('name', 'Name', 'text', { required: true }), T('role', 'Team / position', 'select', { options: TEAM_ROLE_OPTIONS, required: true }), T('department', 'Department'), T('photoUrl', 'Photo', 'image', { hint: 'Recommended: 800 x 870 px (portrait).' }),
  T('email', 'Email', 'email'), T('linkedinUrl', 'LinkedIn URL', 'url'), T('order', 'Display order', 'number')];
const LOGO_SIZES = { Title: '1600 x 900', Diamond: '1400 x 788', Gold: '1200 x 675', Silver: '1000 x 563', Bronze: '800 x 450', Partner: '600 x 338' };
const logoHint = form => {
  const tier = Object.keys(LOGO_SIZES).find(name => name.toLowerCase() === String(form?.tier ?? '').trim().toLowerCase());
  return `Recommended${tier ? ` for ${tier}` : ''}: ${LOGO_SIZES[tier] || LOGO_SIZES.Gold} px. A transparent PNG works well.`;
};
const SPONSOR = [T('name', 'Name', 'text', { required: true }), T('tier', 'Tier', 'select', { options: SPONSOR_TIER_ORDER, required: true }), T('logoUrl', 'Logo', 'image', { hint: logoHint }), T('websiteUrl', 'Website', 'url')];
const MESS = [T('name', 'Name', 'text', { required: true }), T('description', 'Description', 'textarea'), T('price', 'Price (₹)', 'number'), T('imageUrl', 'Image', 'image', { hint: 'Recommended: 800 x 800 px (square).' })];
const PAYMENT = [T('qrImageUrl', 'Payment QR image', 'image', { hint: 'Recommended: 1000 x 1000 px (square).' }), T('upiId', 'UPI ID', 'text', { required: true }), T('note', 'Payment instructions (bank transfer and cheque details)', 'textarea')];
const NOTICE = [
  T('title', 'Title', 'text', { required: true }),
  T('message', 'Message', 'textarea', { required: true }),
  T('link', 'Optional link', 'url'),
  T('priority', 'Priority (0-5)', 'number'),
  T('active', 'Published', 'checkbox'),
  T('expiresAt', 'Expiry', 'datetime'),
];

const TABS = [['fest', 'Fest Info'], ['sections', 'Page content'], ['notices', 'Notices'], ['events', 'Events'], ['results', 'Results'], ['workshops', 'Workshops'], ['pronites', 'Pronites'], ['team', 'Team'], ['gallery', 'Gallery'], ['sponsors', 'Sponsors'], ['merchandise', 'Merchandise'], ['mess', 'Mess Options'], ['payment', 'Payment QR'], ['participants', 'Participants'], ['register', 'Register Person'], ['ambassadors', 'Ambassadors'], ['regs', 'Registrations'], ['messregs', 'Mess Regs'], ['places', 'Campus Map'], ['checkin', 'Check-in QR'], ['verify', 'Desk Verify'], ['admins', 'Admins']];

export default function Admin() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'fest', id = params.get('id');
  const panel = {
    fest: <SingleForm title="Fest info" load={api.getFest} save={api.admin.updateFest} remove={api.admin.deleteFest} fields={FEST}
      blank={{ name: '', tagline: '', startDate: '', endDate: '', venue: '', aboutHtml: '', heroImageUrl: '', contactEmail: '', contactPhone: '', accommodationOpen: false, messOpen: false, pronitesOpen: false }} />,
    sections: <CrudTab title="Page section" load={api.getPageSections} resource={api.admin.pageSections}
      fields={[T('page', 'Page', 'select', { options: ['/', '/about', '/events', '/workshops', '/gallery', '/merchandise', '/pronites', '/mess', '/accommodations', '/sponsors', '/team', '/campus-ambassador', '/auth', '/qrs', '/map', '/profile'], required: true }),
        T('title', 'Heading', 'text', { required: true }), T('body', 'Content', 'rich'), T('order', 'Display order', 'number')]}
      blank={{ page: '/', title: '', body: '', order: 0 }} label={s => s.page + ' · ' + s.title} />,
    notices: <CrudTab
      title="Notice"
      load={api.admin.notices.list}
      resource={{ update: api.admin.notices.update, create: api.admin.notices.create, remove: api.admin.notices.remove }}
      fields={NOTICE}
      label={x => x.title}
      blank={{ title: '', message: '', link: '', priority: 0, active: true, expiresAt: '' }}
    />,
    events: <CrudTab title="Event" load={api.getEvents} resource={api.admin.events} fields={EVENT} label={x => x.name} initialId={id} prepare={b => ({ ...b, slug: b.slug || slugify(b.name) })}
      blank={{ name: '', category: '', description: '', rules: '', imageUrl: '', startTime: '', endTime: '', venue: '', prizePool: 0, prizeBreakdown: [], registrationFee: 0, teamSize: { min: 1, max: 1 }, registrationOpen: true, contact: { name: '', phone: '' } }} />,
    workshops: <CrudTab title="Workshop" load={api.getWorkshops} resource={api.admin.workshops} fields={WORKSHOP} label={x => x.title} initialId={id}
      blank={{ title: '', description: '', imageUrl: '', speaker: '', startTime: '', endTime: '', venue: '', fee: 0, seatsTotal: 0, seatsLeft: 0 }}
      prepare={keepSeats} />,
    pronites: <CrudTab title="Pronite" load={api.getPronites} resource={api.admin.pronites} fields={PRONITE} label={x => x.title} initialId={id}
      blank={{ title: '', speaker: '', description: '', imageUrl: '', startTime: '', endTime: '', venue: '', fee: 0, seatsTotal: 0, seatsLeft: 0 }}
      prepare={keepSeats} />,
    team: <CrudTab title="Team member" load={api.getTeam} resource={api.admin.team} fields={TEAM} label={x => `${x.name} (${x.role})`} initialId={id}
      blank={{ name: '', role: 'Member', department: '', photoUrl: '', email: '', linkedinUrl: '', order: 1 }} />,
    gallery: <CrudTab title="Gallery photo" load={api.getGallery} resource={api.admin.gallery}
      fields={[T('caption', 'Caption', 'text', { required: true }), T('imageUrl', 'Photo', 'image', { hint: 'Recommended: 1600 x 1000 px (landscape; cropped to fit).' })]}
      label={photo => photo.caption} blank={{ caption: '', imageUrl: '' }} />,
    sponsors: <CrudTab title="Sponsor" load={api.getSponsors} resource={api.admin.sponsors} fields={SPONSOR} label={x => `${x.name} (${x.tier})`} initialId={id}
      blank={{ name: '', tier: 'Silver', logoUrl: '', websiteUrl: '' }} />,
    mess: <CrudTab title="Mess option" load={api.getMessOptions} resource={api.admin.messOptions} fields={MESS} label={x => x.name} blank={{ name: '', description: '', price: 0, imageUrl: '' }} />,
    merchandise: <MerchandiseTab />,
    payment: <SingleForm title="Payment QR & UPI" load={api.getPaymentInfo} save={api.admin.updatePayment} remove={api.admin.deletePayment} fields={PAYMENT}
      blank={{ qrImageUrl: '', upiId: '', note: '' }} />,
    participants: <ParticipantsTab />,
    results: <ResultsTab />,
    places: <PlacesTab />,
    register: <RegisterPerson />,
    ambassadors: <AmbassadorsTab />,
    regs: <RegTable />, messregs: <RegTable mess />, checkin: <StationTab />, verify: <VerifyTab />, admins: <AdminsTab />,
  }[tab];

  return (
    <DestinationPage world="admin" title="Admin">
      <p className="muted">UI is hidden for non-admins, but permissions are enforced by the server.</p>
      <div className="panel chips admin-tabs" role="tablist" aria-label="Admin sections">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`chip ${tab === k ? 'on' : ''}`} onClick={() => setParams({ tab: k })}>{l}</button>)}
      </div>
      <div key={tab + (id || '')} role="tabpanel">{panel}</div>
    </DestinationPage>
  );
}
