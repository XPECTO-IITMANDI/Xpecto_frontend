/**
 * Unpacks what tools/blender/pack.py packed. It runs as a worker, away from the page, so that scrolling and tapping stay
 * smooth meanwhile. files.js talks to it, and calls these functions itself where a browser has no workers.
 */
const KINDS = { u4: Uint32Array, u2: Uint16Array, i2: Int16Array, u1: Uint8Array, i1: Int8Array };

/** Reads a file of arrays. Each holds the steps from row to row, with its low bytes first and its high bytes after them. */
export async function arrays(packed) {
  const bytes = await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const long = new DataView(bytes).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, long))), raw = new Uint8Array(bytes, 4 + long), made = {}, rows_ = {};
  // All of them share one block of memory, which can be handed over in one go.
  const entries = Object.entries(head.arrays); let size = 0;
  const places = entries.map(([, [kind, rows, wide, , unit]]) => { const at = size; size += Math.ceil(rows * wide * (unit ? 4 : KINDS[kind].BYTES_PER_ELEMENT) / 4) * 4; return at; }), block = new ArrayBuffer(size);
  entries.forEach(([name, [kind, rows, wide, at, unit, ...low]], i) => {
    rows_[name] = rows;
    const { BYTES_PER_ELEMENT: bytes_ } = KINDS[kind], all = rows * wide, whole = new KINDS[kind](unit ? new ArrayBuffer(all * bytes_) : block, unit ? 0 : places[i], all);
    let n = at;
    for (let c = 0; c < wide; c++) {
      let value = 0, to = c; const end = n + rows;
      if (bytes_ === 1) for (; n < end; n++, to += wide) { const step = raw[n]; value += (step >>> 1) ^ -(step & 1); whole[to] = value; }
      else if (bytes_ === 2) for (const high = all; n < end; n++, to += wide) { const step = raw[n] | raw[n + high] << 8; value += (step >>> 1) ^ -(step & 1); whole[to] = value; }
      else for (const next = all; n < end; n++, to += wide) { const step = raw[n] | raw[n + next] << 8 | raw[n + next * 2] << 16 | raw[n + next * 3] << 24; value += (step >>> 1) ^ -(step & 1); whole[to] = value; }
    }
    made[name] = whole;
    if (unit) { const out = made[name] = new Float32Array(block, places[i], all); for (let k = 0, c = 0; k < all; k++) { out[k] = whole[k] * unit + low[c]; if (++c === wide) c = 0; } }
  });
  delete head.arrays;
  return [{ ...head, made, rows: rows_ }, [block]];
}

/** Cuts a sheet of square tiles, `across` to a row, into the layers of an array texture. */
export async function tiles(sheet, across, count) {
  const picture = await createImageBitmap(sheet, { colorSpaceConversion: 'none' }), side = picture.width / across, data = new Uint8Array(side * side * 4 * count);
  const canvas = globalThis.OffscreenCanvas ? new OffscreenCanvas(side, side) : Object.assign(document.createElement('canvas'), { width: side, height: side }), c = canvas.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < count; i++) { c.drawImage(picture, -(i % across) * side, -Math.floor(i / across) * side); data.set(c.getImageData(0, 0, side, side).data, i * side * side * 4); }
  picture.close();
  return [{ data, side }, [data.buffer]];
}

if (typeof document === 'undefined' && typeof self !== 'undefined') self.onmessage = async ({ data: { id, job, args } }) => {
  try { const [made, moved] = await { arrays, tiles }[job](...args); self.postMessage({ id, made }, moved); } catch (error) { self.postMessage({ id, error: String(error) }); }
};
