import * as THREE from 'three';

/** Where tools/blender/pack.py puts the island: shapes, light, people and photographs. */
const FROM = '/village/world/';
const get = async (file, signal) => { const reply = await fetch(`${FROM}${file}?v=${__ISLAND__}`, { signal }); if (!reply.ok) throw new Error(`${file}: ${reply.status}`); return reply; };

const KINDS = { u4: Uint32Array, u2: Uint16Array, i2: Int16Array, u1: Uint8Array, i1: Int8Array };
/** Reads a file of arrays. Each holds the steps from row to row, with its low bytes first and its high bytes after them. */
export async function unpack(file, signal) {
  const { body } = await get(file, signal), bytes = await new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const long = new DataView(bytes).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, long))), raw = new Uint8Array(bytes, 4 + long);
  /** One array, with its rows side by side. */
  const array = name => {
    const [kind, rows, wide, at] = head.arrays[name], out = new KINDS[kind](rows * wide), size = out.BYTES_PER_ELEMENT, all = rows * wide;
    for (let c = 0, n = 0; c < wide; c++) for (let r = 0, value = 0, to = c; r < rows; r++, n++, to += wide) {
      let step = raw[at + n];
      for (let b = 1; b < size; b++) step |= raw[at + n + all * b] << (8 * b);
      value += (step >>> 1) ^ -(step & 1); out[to] = value;
    }
    return out;
  };
  return { ...head, array, rows: name => head.arrays[name][1] };
}

// Safari before 17 can't make bitmaps without mixing in their transparency.
const old = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) && Number(/version\/(\d+)/i.exec(navigator.userAgent)?.[1]) < 17;
async function picture(file, signal) {
  const blob = await (await get(file, signal)).blob();
  if (!old && window.createImageBitmap) return createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const image = new Image(), url = URL.createObjectURL(blob); image.src = url;
  try { await image.decode(); } finally { URL.revokeObjectURL(url); }
  return image;
}

/** A picture as a texture. Its first row is the top one, so shaders count v downwards. */
export async function texture(file, { colour = false, repeat = false, sharp = 4, signal } = {}) {
  const made = new THREE.Texture(await picture(file, signal));
  made.flipY = false; made.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; made.anisotropy = sharp;
  if (repeat) made.wrapS = made.wrapT = THREE.RepeatWrapping;
  made.minFilter = THREE.LinearMipmapLinearFilter; made.generateMipmaps = made.needsUpdate = true;
  return made;
}

/** A sheet of square tiles as an array texture, one layer for each. */
export async function layers(file, across, count, { colour = false, signal } = {}) {
  const sheet = await picture(file, signal), side = sheet.width / across, canvas = document.createElement('canvas'), data = new Uint8Array(side * side * 4 * count);
  canvas.width = canvas.height = side;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < count; i++) { c.drawImage(sheet, -(i % across) * side, -Math.floor(i / across) * side); data.set(c.getImageData(0, 0, side, side).data, i * side * side * 4); }
  sheet.close?.();
  const made = new THREE.DataArrayTexture(data, side, side, count);
  Object.assign(made, { format: THREE.RGBAFormat, colorSpace: colour ? THREE.SRGBColorSpace : THREE.NoColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  return made;
}

export const json = async (file, signal) => (await get(file, signal)).json();
