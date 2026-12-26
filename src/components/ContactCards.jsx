import { contactGroups } from '../contacts';

export default function ContactCards({ fest }) {
  const groups = contactGroups(fest);
  if (!groups.length) return null;
  return <section aria-label="Festival contacts">
    <h2 className="section-title">Get in touch</h2>
    <div className="contact-grid">{groups.map(({ label, email, phones }) =>
      <section key={label} className="panel contact-card">
        <h3>{label}</h3>
        {email && <a href={'mailto:' + email}>{email}</a>}
        {!!phones?.length && <ul>{phones.map(phone => <li key={phone}>
          <a href={'tel:' + phone.replace(/[^+\d]/g, '')}>{phone}</a>
        </li>)}</ul>}
      </section>)}</div>
  </section>;
}
