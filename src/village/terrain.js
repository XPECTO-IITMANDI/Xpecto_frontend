import * as THREE from 'three';
import { LAND } from './ground';
import { TAU, seeded } from './random';
import { stream } from './river';
import { SKINS, TILE } from './skins';

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const lattice = (x, z) => { const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); };
function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return mix(mix(lattice(i, j), lattice(i + 1, j), u), mix(lattice(i, j + 1), lattice(i + 1, j + 1), u), v);
}

/** Level ground for what stands on the hills: [x, z, radius, height]. */
export const PADS = {
  tower: [10.6, -25.6, 3.3, 3.6], temple: [36.4, -18.6, 2.6, 3.7], lake: [31.4, -15.4, 3.3, 2.3],
  hostels: [-13.5, -24.6, 3.4, 2.8], hostelsUp: [-9.6, -29, 3.6, 5.1], hostelsFar: [-18.8, -28.4, 3, 5],
};
// Forested hills close behind the village, and the snow peaks beyond them: [x, z, height, reach].
const HILLS = [[-37, -19, 5.4, 10], [-22, -34, 4, 9], [0, -34, 3.2, 9], [17, -31, 4.6, 7], [36, -17, 6, 9], [34, -31, 5, 9], [-47, -10, 6, 10], [48, -8, 6, 11]];
const PEAKS = [[-55, -40, 17, 17], [-38, -45, 21, 16], [-22, -49, 17, 13], [-7, -46, 20, 14], [9, -50, 25, 16], [22, -56, 16, 11], [40, -47, 22, 16], [57, -40, 18, 16]];

/** How far a spot lies outside the island's lawn, roughly in units. */
const beyond = (x, z) => ((Math.abs(x / LAND.x) ** 2.9 + Math.abs(z / LAND.z) ** 2.9) ** (1 / 2.9) - 1) * 22;

/** The height of the valley behind the village. Below the sea where there is none. */
export function rise(x, z) {
  const out = beyond(x, z), back = smooth(-3.5, -11, z);
  let y = 3.4 * smooth(.1, 2.6, out) + smooth(1.5, 16, out) * 3 + (noise(x * .22, z * .22) - .4) * 1.9 * smooth(1, 6, out);
  for (const [hx, hz, h, reach] of HILLS) y += h * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / reach ** 2) * smooth(.5, 6, out);
  for (const [px, pz, h, reach] of PEAKS) {
    const dx = x - px, dz = z - pz, turn = Math.atan2(dx, dz), d = Math.hypot(dx, dz) / reach * (1 + Math.sin(turn * 3 + px) * .13 + Math.sin(turn * 7 + pz) * .08);
    if (d < 1) y = Math.max(y, y * .5 + h * (1 - d) ** 1.2 + (noise(x * .5, z * .5) - .5) * 2.4 * (1 - d));
  }
  for (const [px, pz, r, level] of Object.values(PADS)) { const d = Math.hypot(x - px, z - pz); if (d < r + 3) y = mix(level, y, smooth(r, r + 3, d)); }
  // The river keeps to a gorge, which ends in a cliff at the waterfall.
  const { away, y: water, wide } = stream(x, z), floor = z > -21.2 ? mix(water, -2.6, smooth(-21.2, -20.6, z)) : water;
  if (z < -10) y = mix(Math.min(y, floor - .55), y, smooth(wide * .9, wide + 2.4, away));
  return y * back - 2.4 * (1 - back) - 2 * (1 - smooth(-.4, .5, out));
}

const COLORS = Object.fromEntries(Object.entries({ sand: '#d9c08a', meadow: '#86c13d', grass: '#5fa637', wood: '#3a7d3d', heath: '#8d9a55', rock: '#8590ab', slate: '#68738f', cliff: '#a99f8c', snow: '#ffffff', ice: '#dbe8fb' }).map(([name, css]) => [name, new THREE.Color(css)]));

/** The hills and the Himalaya behind the island, as one piece of land. */
export function createTerrain(paint) {
  const xs = [], zs = [];
  for (let x = -78; x < 78.1; x += Math.abs(x) > 46 ? 2.4 : 1.15) xs.push(x);
  for (let z = -4; z > -70; z -= z > -34 ? .95 : 1.9) zs.push(z);
  const w = xs.length, h = zs.length, high = new Float32Array(w * h), normals = new Float32Array(w * h * 3), tints = new Float32Array(w * h * 3), stony = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) high[j * w + i] = rise(xs[i] + (lattice(i, j) - .5) * .3, zs[j]);
  const n = new THREE.Vector3(), tint = new THREE.Color();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const at = j * w + i, l = Math.max(0, i - 1), r = Math.min(w - 1, i + 1), f = Math.max(0, j - 1), b = Math.min(h - 1, j + 1), x = xs[i], z = zs[j], y = high[at];
    n.set((high[j * w + l] - high[j * w + r]) / (xs[r] - xs[l]), 1, (high[b * w + i] - high[f * w + i]) / (zs[f] - zs[b])).normalize();
    normals.set([n.x, n.y, n.z], at * 3);
    const patch = noise(x * .3 + 7, z * .3), fine = noise(x * .9, z * .9 + 4), line = 8 + patch * 2.6, steep = 1 - n.y;
    tint.copy(COLORS.wood).lerp(COLORS.grass, smooth(.35, .6, patch)).lerp(COLORS.meadow, smooth(.55, .85, patch) * .8 + (y < 2 ? .2 : 0));
    if (y > 5.6) tint.lerp(COLORS.heath, smooth(5.6, 7.6, y + fine));
    let bare = smooth(.36, .55, steep) * (y > 1 ? 1 : .7); tint.lerp(y > 7 ? COLORS.rock : COLORS.cliff, bare * (y < 3.4 ? .45 : 1)); if (y < 3.4) bare *= .5;
    if (y > line - 1.4) { const cold = smooth(line - 1.4, line, y + fine * .8); tint.lerp(COLORS.rock, cold * (1 - bare)); bare = Math.max(bare, cold); }
    if (y > line) tint.lerp(fine > .55 ? COLORS.snow : COLORS.ice, smooth(line, line + .8, y) * (1 - smooth(.62, .8, steep) * .7));
    if (y < .5 && beyond(x, z) > 2) tint.lerp(COLORS.sand, smooth(.5, -.3, y));
    tints.set([tint.r, tint.g, tint.b], at * 3); stony[at] = bare > .5 || y < -.2 ? 1 : 0;
  }
  const at = [], normal = [], color = [], skin = [];
  const corner = (k, layer, tile) => {
    const i = k % w, j = (k - i) / w;
    at.push(xs[i], high[k], zs[j]); normal.push(normals[k * 3], normals[k * 3 + 1], normals[k * 3 + 2]); color.push(tints[k * 3], tints[k * 3 + 1], tints[k * 3 + 2]);
    skin.push(xs[i] / tile, (zs[j] - high[k] * .8) / tile, layer);
  };
  const p = new THREE.Vector3(), q = new THREE.Vector3(), spot = (out, k) => out.set(xs[k % w], high[k], zs[Math.floor(k / w)]);
  const face = (a, b, c) => {
    if (Math.max(high[a], high[b], high[c]) < -1.8) return;
    const kind = stony[a] + stony[b] + stony[c] > 1 ? 'rock' : 'leaf', layer = SKINS.indexOf(kind), tile = TILE[kind] * (kind === 'rock' ? 1.8 : .95), from = normal.length;
    for (const k of [a, b, c]) corner(k, layer, tile);
    if (kind !== 'rock') return;
    // Rock and snow are cut in flat faces, each of one colour.
    spot(n, a); spot(p, b).sub(n); spot(q, c).sub(n); p.cross(q).normalize(); if (p.y < 0) p.negate();
    const height = (high[a] + high[b] + high[c]) / 3, line = 8.4 + noise(n.x * .3 + 7, n.z * .3) * 2.4;
    tint.setRGB(...[0, 1, 2].map(i => (tints[a * 3 + i] + tints[b * 3 + i] + tints[c * 3 + i]) / 3));
    if (height > line - 1.6) tint.copy(height > line && p.y > .42 ? noise(n.x, n.z) > .4 ? COLORS.snow : COLORS.ice : p.y > .6 ? COLORS.rock : COLORS.slate);
    for (let i = from; i < from + 9; i += 3) { normal[i] = p.x; normal[i + 1] = p.y; normal[i + 2] = p.z; color[i] = tint.r; color[i + 1] = tint.g; color[i + 2] = tint.b; }
  };
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; face(a, b, d); face(a, d, c); }
  const geometry = new THREE.BufferGeometry();
  for (const [name, values] of Object.entries({ position: at, normal, color, skin })) geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, 3));
  const land = new THREE.Mesh(geometry, paint.solid);
  land.receiveShadow = true;
  return land;
}

/** Spots for the trees on the hills: [x, y, z, size, turn]. `amount` thins them for small screens. */
export function woods(amount) {
  const random = seeded(47), spots = [];
  for (let i = 0; i < 1500 * amount; i++) {
    const x = (random() - .5) * 122, z = -8 - random() ** 1.15 * 34, y = rise(x, z), out = beyond(x, z);
    if (out < 1.7 || y < .7 || y > 7.4 || noise(x * .3 + 7, z * .3) > .5 + random() * .3) continue;
    if (Object.values(PADS).some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r + .9) || stream(x, z).away < 2.9) continue;
    if (Math.abs(rise(x + .6, z) - rise(x - .6, z)) > 1.7) continue;
    spots.push([x, y - .15, z, .52 + random() * .42, random() * TAU]);
  }
  return spots;
}
