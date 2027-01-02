import { Link } from 'react-router';
import { medalTable } from '../live';
import '../styles/live.css';

const PLACES = ['Special mention', '1st place', '2nd place', '3rd place'];
const METALS = ['Gold', 'Silver', 'Bronze'];

export function Medal({ place }) {
  return <i className="medal" data-place={place} role="img" aria-label={PLACES[place]}>{place || '★'}</i>;
}

/** Who won an event, best first. */
export function Winners({ winners }) {
  return <ol className="winners">{winners.map((winner, i) => <li key={i} data-place={winner.place}>
    <Medal place={winner.place} /><span><b>{winner.name}</b>{winner.college && <small>{winner.college}</small>}</span>
  </li>)}</ol>;
}

/** Colleges ranked by medals. `top` limits the rows. */
export default function MedalTable({ events, top = Infinity }) {
  const rows = medalTable(events);
  if (!rows.length) return null;
  return <div className="table-wrap medal-table"><table>
    <caption>First places count first, then second, then third.</caption>
    <thead><tr><th scope="col">Rank</th><th scope="col">College</th>{METALS.map((metal, i) => <th key={metal} scope="col" title={metal}><Medal place={i + 1} /></th>)}</tr></thead>
    <tbody>{rows.slice(0, top).map(row => <tr key={row.college}>
      <td>{row.rank}</td><th scope="row">{row.college}</th>{row.medals.map((n, i) => <td key={i} data-none={!n || undefined}>{n}</td>)}
    </tr>)}</tbody>
  </table>{rows.length > top && <p><Link to="/results">All {rows.length} colleges</Link></p>}</div>;
}
