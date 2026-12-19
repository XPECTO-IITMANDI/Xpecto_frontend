const MAX_SIDE = 800;

/**
 * Re-encodes a picked image as a small JPEG, so full-size phone photos upload quickly.
 * This also drops the photo's metadata, such as where it was taken.
 */
export async function shrinkPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const c = canvas.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height); // JPEG has no transparency
    c.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', .85));
    return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
  } catch {
    throw new Error('This image could not be opened. Choose a PNG, JPG or WEBP photo.');
  } finally { URL.revokeObjectURL(url); }
}
