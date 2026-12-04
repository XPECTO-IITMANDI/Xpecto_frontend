import { useEffect, useRef, useState } from 'react';
import api from '../api';
import { useMotion } from '../context/MotionContext';
import useAsync from '../hooks/useAsync';
import ErrorState from '../components/ErrorState';
import DestinationPage from '../components/DestinationPage';
import '../styles/gallery.css';


function PuzzleFrame({ photo, index }) {
  const frame = useRef(null);
  const { playing } = useMotion();
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!playing || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [playing]);

  return <figure ref={frame} className="memory-frame">
    <div className="memory-aperture">
      <img className="memory-photo" src={photo.imageUrl} alt="" fetchPriority={index === 0 ? "high" : "auto"} loading={index === 0 ? 'eager' : 'lazy'}
        onLoad={() => setLoaded(true)} />
      {loaded && visible && playing && <div className="memory-puzzle" aria-hidden="true"
        style={{'--frame-image':`url(${JSON.stringify(photo.imageUrl)})`}}>
        {Array.from({length:12}, (_, tile) => {
          const col = tile % 4, row = Math.floor(tile / 4);
          const next = (tile * 5 + 3) % 12;
          return <div key={tile} className="memory-tile" style={{
            '--from-x': (next % 4 - col) * 100 + '%',
            '--from-y': (Math.floor(next / 4) - row) * 100 + '%',
            '--left': -col * 100 + '%',
            '--top': -row * 100 + '%',
            '--delay': tile * .025 + 's'
          }} />;
        })}
      </div>}
    </div>
    <figcaption>{photo.caption}</figcaption>
  </figure>;
}

export default function Gallery() {
  const {data, error, reload} = useAsync(api.getGallery, []);
  const fest = useAsync(api.getFest);
  const photos = data;
  return <DestinationPage world="gallery" eyebrow="XPECTO photo archive">
    {fest.data?.trailerUrl && <p><a className="btn-slash" href={fest.data.trailerUrl}>Watch the XPECTO trailer on YouTube ↗</a></p>}
    {error ? <ErrorState message={error.message} onRetry={reload}/> : !photos ? <p role="status">Loading photographs…</p>
      : !photos.length ? <p>No photographs have been published yet.</p> : <div className="memory-wall">{photos.map((photo,index) => <PuzzleFrame key={photo.id} photo={photo} index={index}/>)}</div>}
  </DestinationPage>;
}
