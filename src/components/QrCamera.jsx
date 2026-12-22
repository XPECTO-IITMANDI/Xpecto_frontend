import { useEffect, useRef, useState } from 'react';

/** Camera view that reports the first QR it reads. The scanner library is only downloaded when the camera is opened. */
export default function QrCamera({ onCode, onClose }) {
  const video = useRef(null);
  const report = useRef(onCode);
  report.current = onCode;
  const [problem, setProblem] = useState('');
  useEffect(() => {
    let scanner, closed = false, found = false;
    import('qr-scanner').then(({ default: QrScanner }) => {
      if (closed) return;
      scanner = new QrScanner(video.current, result => {
        if (found) return;
        found = true;
        report.current(result.data);
      }, { returnDetailedScanResult: true, highlightScanRegion: true, preferredCamera: 'environment' });
      return scanner.start();
    }).catch(() => {
      if (!closed) setProblem(window.isSecureContext
        ? 'The camera could not be opened. Allow camera access for this site, or scan with your phone\'s camera app.'
        : 'Browsers only allow the camera on HTTPS pages. Scan with your phone\'s camera app instead.');
    });
    return () => { closed = true; scanner?.destroy(); };
  }, []);
  return <div className="desk-camera">
    {problem ? <p role="alert">{problem}</p> : <video ref={video} muted playsInline />}
    <button type="button" className="link-btn" onClick={onClose}>Close camera</button>
  </div>;
}
