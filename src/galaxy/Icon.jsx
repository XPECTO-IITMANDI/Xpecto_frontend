const shapes = {
  tshirt: <path d="M8 3 3 5 1 10l4 2 2-3v12h10V9l2 3 4-2-2-5-5-2c-.6 3-7.4 3-8 0Z"/>,
  hoodie: <><path d="M8 7c0-3 1.4-5 4-5s4 2 4 5l4 2 2 10-3 .8-2-7v9H7v-9l-2 7-3-.8L4 9Z"/><path d="m8 7 4 3 4-3m-5 3v3m3-3v3m-5 5 1-2h4l1 2"/></>,
  pause: <><path d="M8 5v14M16 5v14" strokeWidth="2.6"/></>,
  play: <path d="m7 4 12 8-12 8z"/>,
  brand: <><path fill="currentColor" stroke="none" d="m15.3 1.4-2 6.8 7 4.8-8.4.3-3.8 9.3.6-9.1-6.2-2 7.3-1.4z"/><path d="M3 18c-3.4 1.5-.7-1.9 4.7-6.4S20.5 3.1 21.8 4.2c1.3 1.2-3.4 6-9.7 10.4-3.4 2.4-6.7 4-9.1 4.6" strokeWidth="1.2"/></>,
  flight: <><path d="m3 11 18-8-8 18-2.2-7.8Z"/><path d="m11 13 5-5"/></>,
  chart: <><circle cx="12" cy="12" r="8.2"/><ellipse cx="12" cy="12" rx="12" ry="3.7" transform="rotate(-34 12 12)"/></>,
  grid: <><rect x="3" y="3" width="6.5" height="6.5" rx="1"/><rect x="14.5" y="3" width="6.5" height="6.5" rx="1"/><rect x="3" y="14.5" width="6.5" height="6.5" rx="1"/><rect x="14.5" y="14.5" width="6.5" height="6.5" rx="1"/></>,
  pilot: <><circle cx="12" cy="8" r="3.3"/><path d="M4.8 20c.5-4.3 2.9-6.2 7.2-6.2s6.7 1.9 7.2 6.2"/></>,
  target: <><circle cx="12" cy="12" r="7"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></>,
  help: <><circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.7 2.7 0 1 1 4 2.4c-1.1.7-1.3 1.2-1.3 2.5M12 17h.01"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  orbit: <><circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-35 12 12)"/><circle cx="5.5" cy="17.5" r="1.6" fill="currentColor"/></>,
};

export default function Icon({name, size = 20}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{shapes[name]}</svg>;
}
