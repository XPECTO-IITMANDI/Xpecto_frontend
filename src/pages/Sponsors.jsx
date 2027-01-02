import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import api from '../api';
import DestinationPage from '../components/DestinationPage';
import ErrorState from '../components/ErrorState';
import { useAuth } from '../context/AuthContext';
import { useFestival } from '../context/FestivalContext';
import useAsync from '../hooks/useAsync';
import { compareByPreferredOrder, festName, SPONSOR_TIER_ORDER } from '../utils';
import '../styles/sponsors.css';

// Earlier sample records store a neon nameplate as their logo. Use the same
// plain-text treatment as a missing logo, so the old frame doesn't reappear.
const sampleFrame = encodeURIComponent('M8 18 L18 8 M272 62 L262 72');

function sponsorWebsite(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || /^(www\.)?example\.com$/i.test(url.hostname)) return null;
    return url.href;
  } catch {
    return null;
  }
}

function SponsorTile({ sponsor, featured }) {
  const { logoUrl, name } = sponsor;
  const [failedUrl, setFailedUrl] = useState(null);
  const hasLogo = logoUrl && logoUrl !== failedUrl &&
    !(logoUrl.startsWith('data:image/svg+xml;utf8,') && logoUrl.includes(sampleFrame));
  const website = sponsorWebsite(sponsor.websiteUrl);
  const content = <>
    {hasLogo ? <img className="sponsor-brand-logo" src={logoUrl} alt={name}
      loading={featured ? 'eager' : 'lazy'} decoding="async" onError={() => setFailedUrl(logoUrl)} /> :
      <span className="sponsor-brand-name">{name}</span>}
    {website && <span className="sponsor-outbound" aria-hidden="true">↗</span>}
  </>;

  return <li className="sponsor-cell">
    {website ? <a className="sponsor-brand" href={website} target="_blank" rel="noopener noreferrer"
      aria-label={`Visit ${name} website (opens in a new tab)`}>{content}</a> :
      <div className="sponsor-brand">{content}</div>}
  </li>;
}

function tierLabel(tier, count) {
  if (tier === 'Partner') return count === 1 ? 'Partner' : 'Partners';
  if (!SPONSOR_TIER_ORDER.includes(tier)) return tier;
  return tier + (count === 1 ? ' sponsor' : ' sponsors');
}

export default function Sponsors() {
  const { data, error, reload } = useAsync(api.getSponsors, []);
  const { isAdmin } = useAuth();
  const { data: fest } = useFestival();
  const groups = useMemo(() => {
    const grouped = new Map();
    for (const sponsor of data || []) {
      const rawTier = sponsor.tier.trim();
      const tier = SPONSOR_TIER_ORDER.find(item => item.toLowerCase() === rawTier.toLowerCase()) || rawTier || 'Other sponsors';
      if (!grouped.has(tier)) grouped.set(tier, []);
      grouped.get(tier).push(sponsor);
    }
    return [...grouped.entries()].sort(([a], [b]) => compareByPreferredOrder(SPONSOR_TIER_ORDER, a, b));
  }, [data]);

  return (
    <DestinationPage world="sponsors" intro={`The companies and organisations behind ${festName(fest)}.`}>
      {isAdmin && <Link to="/admin?tab=sponsors" className="btn btn-blue btn-small sponsor-edit">Edit sponsors</Link>}
      {error ? <ErrorState message={error.message} onRetry={reload} /> :
        !data ? <div className="sponsor-loading" aria-busy="true" aria-label="Loading sponsors">
          <div className="skeleton" /><div className="skeleton" />
        </div> : !groups.length ? <p className="panel empty-note">Sponsors will be announced here.</p> : <>
          {groups.length > 1 && <nav className="sponsor-tier-nav" aria-label="Sponsorship tiers">
            {groups.map(([tier], index) => <a key={tier} href={`#sponsor-tier-${index + 1}`}>{tier}</a>)}
          </nav>}
          <div className="sponsor-directory">
            {groups.map(([tier, sponsors], index) => (
              <section key={tier} className="panel sponsor-tier" data-tier={tier}
                aria-labelledby={`sponsor-tier-${index + 1}`}>
                <h2 id={`sponsor-tier-${index + 1}`} className="sponsor-tier-title">{tierLabel(tier, sponsors.length)}</h2>
                <ul className="sponsor-wall">
                  {sponsors.map(sponsor => <SponsorTile key={sponsor.id}
                    sponsor={sponsor} featured={index === 0} />)}
                </ul>
              </section>
            ))}
          </div>
        </>}
    </DestinationPage>
  );
}
