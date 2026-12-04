import { contactGroups } from '../contacts';
import '../styles/contact-cards.css';

export default function ContactCards({ fest }) {
  const groups = contactGroups(fest);
  if (!groups.length) return null;
  return <section className="department-contacts" aria-label="Festival contacts">
    <h2 className="st-section-heading about-display-heading destination-style-heading">Get in <em>touch</em></h2>
    <div className="department-grid">{groups.map(({ label, email, phones }) =>
      <section key={label} className="department-card">
        <h3>{label}</h3>
        {email && <a className="department-email" href={'mailto:' + email}>{email}</a>}
        {!!phones?.length && <ul>{phones.map(phone => <li key={phone}>
          <a href={'tel:' + phone.replace(/[^+\d]/g, '')}>{phone}</a>
        </li>)}</ul>}
      </section>)}</div>
  </section>;
}
