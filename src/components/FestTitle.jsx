import { festName } from '../utils';

/** 'XPECTO 2027', with the year in its own colour. */
export default function FestTitle({ fest }) {
  const [, name, year] = festName(fest).match(/^(.*?)( \d{4})?$/);
  return <>{name}{year && <span className="fest-year">{year}</span>}</>;
}
