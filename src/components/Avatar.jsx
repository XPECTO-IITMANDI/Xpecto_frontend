import '../styles/avatar.css';
import { useState } from 'react';

/** A person's photo, or their initial when they have none. */
export default function Avatar({ name, photoUrl }) {
  const [broken, setBroken] = useState('');
  if (photoUrl && broken !== photoUrl) {
    return <img className="avatar" src={photoUrl} alt={`Photo of ${name}`} loading="lazy" decoding="async" onError={() => setBroken(photoUrl)} />;
  }
  return <span className="avatar" role="img" aria-label="No photo" title="No photo">{[...(name || '').trim()][0]?.toUpperCase() || '?'}</span>;
}
