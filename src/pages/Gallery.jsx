import { useState } from 'react';
import api from '../api';
import useAsync from '../hooks/useAsync';
import { useFestival } from '../context/FestivalContext';
import ErrorState from '../components/ErrorState';
import DestinationPage from '../components/DestinationPage';
import '../styles/gallery.css';

export default function Gallery() {
  const { data: all, error, reload } = useAsync(api.getGallery, []);
  // A photo whose file is gone from the server leaves the wall, and with none left the page says so.
  const [lost, setLost] = useState(() => new Set());
  const photos = all?.filter(photo => !lost.has(photo.id));
  const { data: fest } = useFestival();
  return <DestinationPage world="gallery" intro="Photographs from past editions of XPECTO.">
    {fest?.trailerUrl && <p><a className="btn btn-red" href={fest.trailerUrl}>Watch the XPECTO trailer on YouTube ↗</a></p>}
    {error ? <ErrorState message={error.message} onRetry={reload} /> : !photos ? <div className="photo-wall" aria-busy="true">{[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 260 }} />)}</div>
      : !photos.length ? <p className="panel empty-note">No photographs have been published yet.</p>
      : <div className="photo-wall">{photos.map((photo, index) => <figure key={photo.id} className="photo-frame">
        <img src={photo.imageUrl} alt="" fetchPriority={index === 0 ? 'high' : 'auto'} loading={index === 0 ? 'eager' : 'lazy'} decoding="async"
          onError={() => setLost(before => new Set(before).add(photo.id))} />
        <figcaption>{photo.caption}</figcaption>
      </figure>)}</div>}
  </DestinationPage>;
}
