import StatusBadge from './StatusBadge';
import { capitalize, fmtDate, fmtMoney } from '../utils';

/** The user's mess registrations. */
export default function MessList({ items }) {
  return (
    <ul className="reg-list">
      {items.map(r => (
        <li key={r.id} className="reg-row">
          <div><h3>{r.messName || `${capitalize(r.messOption)} Mess`}</h3>
            <p className="muted">{fmtDate(r.createdAt)} · {fmtMoney(r.amount)} · Txn {r.transactionId}</p></div>
          <StatusBadge status={r.status} />
        </li>
      ))}
    </ul>
  );
}
