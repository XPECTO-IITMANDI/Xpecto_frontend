import { useEffect, useState } from 'react';

export const ALLOWED = ['image/png', 'image/jpeg', 'image/webp'];
export const MAX_BYTES = 5 * 1024 * 1024;
/** Returns an error message, or '' when the file is valid (PNG/JPG/WEBP, max 5 MB). */
export const validateImage = f => !f ? 'Choose an image.' : !ALLOWED.includes(f.type) ? 'Only PNG, JPG or WEBP images are allowed.' : f.size > MAX_BYTES ? 'Image must be 5 MB or smaller.' : '';

/** File input with validation + preview. Calls onChange(file) with a valid file, or null. `prepare` can convert the picked file first. */
export default function ImageUpload({ id = 'image-upload', label = 'Image', hint, onChange, error, prepare }) {
  const [preview, setPreview] = useState(null);
  const [localErr, setLocalErr] = useState('');
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const pick = async e => {
    const input = e.target;
    let f = input.files[0], msg = ''; if (!f) return;
    if (prepare) try { f = await prepare(f); } catch (x) { msg = x.message; }
    msg ||= validateImage(f);
    if (msg) { setLocalErr(msg); setPreview(null); onChange(null); input.value = ''; return; }
    setLocalErr(''); setPreview(URL.createObjectURL(f)); onChange(f);
  };
  const msg = localErr || error;
  const describedBy = [hint && `${id}-hint`, msg && `${id}-err`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="file" accept={ALLOWED.join(',')} onChange={pick} aria-invalid={!!msg} aria-describedby={describedBy} />
      {hint && <small id={`${id}-hint`} className="muted">{hint}</small>}
      {preview && <img className="upload-preview" src={preview} alt="Selected file preview" />}
      {msg && <span id={`${id}-err`} className="err" role="alert">{msg}</span>}
    </div>
  );
}
