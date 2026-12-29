import * as THREE from 'three';
import * as unpacker from './unpacker';

/** Where tools/blender/pack.py puts the island: shapes, light, people and photographs. */
const FROM = '/village/world/';
/** A file as a blob. On the home page index.html has asked for the first ones already. */
async function get(file, signal) {
  const url = `${FROM}${file}?v=${__ISLAND__}`, early = window.early?.get(url); window.early?.delete(url);
  const here = early && await early; signal?.throwIfAborted();
  if (here) return here;
  const reply = await fetch(url, { signal });
  if (!reply.ok) throw new Error(`${file}: ${reply.status}`);
  return reply.blob();
}

// Two workers, so that a big file doesn't hold up the small ones. They end once the island is complete.
let helpers = null, turn = 0, count = 0;
const waiting = new Map();
function hire() {
  if (helpers) return;
  try {
    helpers = [0, 1].map(() => {
      const helper = new Worker(new URL('./unpacker.js', import.meta.url), { type: 'module' });
      helper.onmessage = ({ data: { id, made, error } }) => { const [done, fail] = waiting.get(id) ?? []; waiting.delete(id); if (error) fail?.(new Error(error)); else done?.(made); };
      // A browser without module workers does the work here instead.
      helper.onerror = event => { event.preventDefault(); helpers = []; for (const [, fail] of waiting.values()) fail(new Error('No worker')); waiting.clear(); };
      return helper;
    });
  } catch { helpers = []; }
}
async function ask(job, args) {
  hire();
  if (helpers.length) try { return await new Promise((done, fail) => { waiting.set(++count, [done, fail]); helpers[turn++ % helpers.length].postMessage({ id: count, job, args }); }); } catch (error) { if (helpers.length) throw error; }
  return (await unpacker[job](...args))[0];
}
/** Lets the workers go. They come back when there is more to unpack. */
export function rest() { if (waiting.size) return; helpers?.forEach(helper => helper.terminate()); helpers = null; }

/** Reads a file of arrays, with the facts that came with them. */
export async function unpack(file, signal) {
  const { made, rows, ...facts } = await ask('arrays', [await get(file, signal)]);
  return { ...facts, array: name => made[name], rows: name => rows[name] };
}

// Safari before 17 can't make bitmaps without mixing in their transparency.
const old = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) && Number(/version\/(\d+)/i.exec(navigator.userAgent)?.[1]) < 17;
async function picture(file, signal) {
  const blob = await get(file, signal);
  if (!old && window.createImageBitmap) return createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const image = new Image(), url = URL.createObjectURL(blob); image.src = url;
  try { await image.decode(); } finally { URL.revokeObjectURL(url); }
  return image;
}
// The graphics card has its own copy, so the browser's can go.
const free = ({ image }) => image.close?.();

/** A picture as a texture. Its first row is the top one, so shaders count v downwards. */
export async function texture(file, { colour = false, repeat = false, sharp = 4, signal } = {}) {
  const made = new THREE.Texture(await picture(file, signal));
  made.flipY = false; made.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; made.anisotropy = sharp; made.onUpdate = free;
  if (repeat) made.wrapS = made.wrapT = THREE.RepeatWrapping;
  made.minFilter = THREE.LinearMipmapLinearFilter; made.generateMipmaps = made.needsUpdate = true;
  return made;
}

/** Pictures of the same size, `side` across, as the layers of one texture. */
export function stack(data, side, count_, colour = false) {
  const made = new THREE.DataArrayTexture(data, side, side, count_);
  Object.assign(made, { format: THREE.RGBAFormat, colorSpace: colour ? THREE.SRGBColorSpace : THREE.NoColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true, onUpdate({ image }) { image.data = null; } });
  return made;
}

/** A sheet of square tiles as an array texture, one layer for each. */
export async function layers(file, across, count_, { colour = false, signal } = {}) {
  const { data, side } = await ask('tiles', [await get(file, signal), across, count_]);
  return stack(data, side, count_, colour);
}

export const json = async (file, signal) => JSON.parse(await (await get(file, signal)).text());
