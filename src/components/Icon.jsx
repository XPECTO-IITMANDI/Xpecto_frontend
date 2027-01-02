const shapes = {
  brand: <><path d="M12 1.8 21 5v7.2c0 5.2-3.8 8.3-9 10-5.2-1.7-9-4.8-9-10V5z" fill="#ffc62b" stroke="#1a2147" strokeWidth="1.8"/><path d="M12 4.2 18.8 6.6v5.6c0 3.8-2.6 6.2-6.8 7.8-4.2-1.6-6.8-4-6.8-7.8V6.6z" fill="#2f74ea" stroke="none"/><path d="m8.3 8 7.4 7.8M15.7 8l-7.4 7.8" stroke="#1a2147" strokeWidth="4.4"/><path d="m8.3 8 7.4 7.8M15.7 8l-7.4 7.8" stroke="#fff" strokeWidth="2.4"/></>,
  menu: <><rect x="3" y="3" width="7.5" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" fill="currentColor"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor"/></>,
  user: <><circle cx="12" cy="7.6" r="4.4" fill="currentColor"/><path d="M3.4 21c.4-5 3.8-7.2 8.6-7.2s8.2 2.2 8.6 7.2z" fill="currentColor"/></>,
  plus: <path d="M12 5v14M5 12h14" strokeWidth="4"/>,
  close: <path d="m6 6 12 12M18 6 6 18" strokeWidth="4"/>,
  tour: <><path d="M3 7.5h12.5v11H3z" fill="currentColor"/><path d="m16 12 5-3v8l-5-3z" fill="currentColor"/><circle cx="6" cy="4.2" r="2.2" fill="currentColor"/><circle cx="12.2" cy="4.2" r="2.2" fill="currentColor"/></>,
  minus: <path d="M5 12h14" strokeWidth="4"/>,
  pin: <><path d="M12 22s7.4-7.4 7.4-12.6A7.4 7.4 0 0 0 4.6 9.4C4.6 14.6 12 22 12 22z" fill="currentColor"/><circle cx="12" cy="9.4" r="2.6" fill="#fff" stroke="none"/></>,
  clock: <><circle cx="12" cy="12" r="8.6" strokeWidth="2.6"/><path d="M12 7.4V12l3 2" strokeWidth="2.6"/></>,
  calendar: <><rect x="3" y="4.6" width="18" height="16.4" rx="3" fill="#fff" stroke="#1a2147"/><path d="M3.6 10V7.4a2.4 2.4 0 0 1 2.4-2.4h12a2.4 2.4 0 0 1 2.4 2.4V10z" fill="#ee4a42" stroke="none"/><path d="M8 2.6v4M16 2.6v4M3 10h18" stroke="#1a2147"/><path d="m8.4 15.4 2.4 2.4 4.8-4.8" stroke="#1a4aae" strokeWidth="2.6"/></>,
  trophy: <><path d="M7 3h10v6.2a5 5 0 0 1-10 0z" fill="#ffc62b" stroke="#a86400"/><path d="M7 5H3.6c0 3.4 1.2 5 3.6 5.4M17 5h3.4c0 3.4-1.2 5-3.6 5.4M12 14.4v3M8 20.6h8l-1.2-3.2H9.2z" stroke="#a86400" fill="#ffc62b"/></>,
  coin: <><circle cx="12" cy="12" r="9" fill="#ffc62b" stroke="#a86400"/><circle cx="12" cy="12" r="5.6" fill="#ffe07a" stroke="none"/><path d="m12 8.2 1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4z" fill="#d98a06" stroke="none"/></>,
};

export default function Icon({ name, size = 20 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{shapes[name]}</svg>;
}
