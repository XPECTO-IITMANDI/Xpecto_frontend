import * as THREE from 'three';

// How much goes over at once: a megapixel or so, which fits between two pictures of the village.
const PIXELS = 2 ** 20;

/** Puts a new texture on the graphics card a strip or a few layers at a time: one long piece would stop everything that moves. Each step of this generator is one piece. */
export function* pour(renderer, made) {
  const { image, source } = made, { width, height, depth = 1 } = image;
  // Room for it first, with nothing in it.
  made.onUpdate = null; made.mipmapsAutoUpdate = false; source.dataReady = false;
  renderer.initTexture(made); source.dataReady = true;
  yield;
  // From here on three.js must not upload it again: it would start over with an empty one.
  made.generateMipmaps = false;
  const part = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3()), to = new THREE.Vector3(), copy = from => renderer.copyTextureToTexture(from, made, part, to);
  let last;
  if (made.isDataArrayTexture) {
    const some = Math.max(1, Math.floor(PIXELS / width / height)), layer = width * height * 4;
    for (let i = 0; i < depth; i += some) {
      last = new THREE.DataTexture(image.data.subarray(i * layer, (i + some) * layer), width, height);
      part.max.set(width, height, Math.min(some, depth - i)); to.set(0, 0, i);
      copy(last);
      yield;
    }
  } else {
    const rows = Math.max(64, Math.round(PIXELS / width));
    last = new THREE.Texture(image);
    for (let y = 0; y < height; y += rows) {
      part.min.set(0, y, 0); part.max.set(width, Math.min(height, y + rows), 1); to.set(0, y, 0);
      copy(last);
      yield;
    }
    part.min.y = to.y = 0;
  }
  // Copying one more pixel makes the smaller versions of the whole.
  made.generateMipmaps = made.mipmapsAutoUpdate = true;
  part.max.set(1, 1, 1);
  copy(last);
  if (made.isDataArrayTexture) image.data = null; else image.close?.();
}
