import * as THREE from 'three';
import { GLOW, GOLD, STONE, STONE_DARK, WOOD, WOOD_DARK } from './kit';
import { spokes } from './props';
import { TAU } from './random';
import { PADS } from './terrain';

// The buildings on the hills. They follow the campus at Kamand: white walls in long bands of windows under pale blue metal roofs.
export const WALL = '#f3f5f8', SAND = '#f3dfb0', SHEET = '#a9c6de', SHEET_DARK = '#7fa0be', SLATE = '#66748c';

/** Part of a ring standing on `y`: from angle `a` to `b` (0 faces the viewer), between two radii. */
export function arc(k, inner, outer, h, a, b, color, x, y, z, options = {}) {
  const top = options.crown ?? 0, mid = (inner + outer) / 2, outline = top ? [[inner, 0], [inner, h], [mid, h + top], [outer, h], [outer, 0], [inner, 0]] : [[inner, 0], [inner, h], [outer, h], [outer, 0], [inner, 0]];
  const parts = Math.max(2, Math.ceil(Math.abs(b - a) / TAU * 40));
  // Each side of the outline is its own strip, so that its edges stay sharp.
  for (let i = 0; i < outline.length - 1; i++) {
    const strip = new THREE.LatheGeometry([outline[i + 1], outline[i]].map(([r, v]) => new THREE.Vector2(r, v)), parts, a, b - a);
    k.add(strip, color, x, y, z, { shade: .1, ...options, crown: undefined });
  }
  return k;
}
/** A hipped metal roof over a block, with standing seams. */
export function hip(k, w, d, h, color, x, y, z, { ry = 0, over = .28 } = {}) {
  const a = w / 2 + over, b = d / 2 + over, r = Math.max(.02, a - b), p = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [-r, h, 0], [r, h, 0]];
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute([[0, 1, 5], [0, 5, 4], [1, 2, 5], [2, 3, 4], [2, 4, 5], [3, 0, 4]].flat().flatMap(i => p[i]), 3));
  shape.computeVertexNormals();
  k.put(x, y, z, ry, () => {
    k.box(w + over * 2, .12, d + over * 2, SHEET_DARK, 0, -.12, 0, { skin: 'metal' }).add(shape, color, 0, 0, 0, { skin: 'metal', shade: .12 });
    const seams = Math.round(w / .55);
    for (let i = 1; i < seams; i++) { const sx = -a + i * 2 * a / seams, inside = Math.max(0, Math.abs(sx) - r), top = 1 - inside / b; for (const s of [-1, 1]) k.beam([sx, .02, s * b], [sx, h * top + .02, s * b * (1 - top)], .05, SHEET_DARK, { skin: 'metal', shade: 0 }); }
  });
  return k;
}
/** A white block with rows of windows, as the hostels and departments have. */
export function block(k, x, y, z, w, floors, d, { ry = 0, accent = SAND, roof = SHEET, h = .8 } = {}) {
  const tall = floors * h + .15;
  k.put(x, y, z, ry, () => {
    k.box(w + .16, .5, d + .16, STONE_DARK, 0, -.42, 0).box(w, tall, d, WALL, 0, 0, 0, { round: .05, shade: .1 });
    k.box(w * .24, tall + .02, d + .12, accent, -w * .27, 0, 0, { round: .04, shade: .1 });
    for (let f = 0; f < floors; f++) {
      const wy = f * h + .28, n = Math.max(2, Math.round(w / .62));
      for (let i = 0; i < n; i++) k.box(w / n * .52, h * .46, d + .2, GLOW, -w / 2 + (i + .5) * w / n, wy, 0, { shade: .3 });
      const m = Math.max(1, Math.round(d / .8)); for (let i = 0; i < m; i++) k.box(w + .06, h * .46, d / m * .5, GLOW, 0, wy, -d / 2 + (i + .5) * d / m, { shade: .3 });
      if (f) k.box(w + .1, .07, d + .14, '#d5dce6', 0, f * h + .04, 0);
    }
  });
  hip(k, w, d, .5 + d * .16, roof, x, y + tall + .08, z, { ry });
}

/** The round academic block: five floors of curved windows under a wide disc of a roof. */
function tower(k) {
  const [x, z, , y] = PADS.tower, r = 2.5, floors = 5, h = .86;
  k.cyl(r + .3, r + .5, .5, STONE_DARK, x, y - .4, z, { sides: 28 });
  for (let f = 0; f < floors; f++) {
    k.cyl(r, r, h * .52, WALL, x, y + f * h, z, { sides: 32, shade: .08 }).cyl(r - .12, r - .12, h * .5, GLOW, x, y + f * h + h * .5, z, { sides: 32, shade: .25 });
    k.cyl(r + .1, r + .1, .08, '#d5dce6', x, y + f * h + h * .5, z, { sides: 32 });
    spokes(20, a => k.box(.1, h * .5, .16, WALL, x + Math.sin(a) * (r - .06), y + f * h + h * .5, z + Math.cos(a) * (r - .06), { ry: a }));
  }
  const top = y + floors * h;
  k.cyl(r + .05, r + .05, .24, WALL, x, top, z, { sides: 32 }).turned([[0, .06], [r + .75, 0], [r + .82, .12], [r + .5, .3], [0, .86]], SHEET, x, top + .2, z, { sides: 32, skin: 'metal', shade: .1 });
  spokes(20, a => k.beam([x + Math.sin(a) * (r + .5), top + .5, z + Math.cos(a) * (r + .5)], [x, top + 1.08, z], .06, SHEET_DARK, { skin: 'metal' }));
  k.box(1.1, floors * h + .5, 1, SAND, x - r - .1, y, z + .3, { shade: .1 }).box(1.3, .14, 1.2, SHEET, x - r - .1, y + floors * h + .5, z + .3, { skin: 'metal' });
}

function hostels(k) {
  const row = ([x, z, , y], list) => { for (const [dx, dz, w, floors, d, ry, accent] of list) block(k, x + dx, y, z + dz, w, floors, d, { ry, accent }); };
  row(PADS.hostels, [[-1.9, .5, 2.5, 2, 1.5, .25, SAND], [1.7, .9, 2.4, 2, 1.5, .1, '#ffd27a'], [-.4, -1.6, 3, 3, 1.5, .18, SAND]]);
  row(PADS.hostelsUp, [[-1.6, .4, 2.6, 2, 1.5, .1, '#ffd27a'], [1.9, .1, 2.6, 3, 1.5, -.05, SAND], [.3, -2.1, 3.2, 3, 1.5, 0, SAND]]);
  row(PADS.hostelsFar, [[-1.2, .4, 2.6, 3, 1.5, .3, SAND], [1.7, -.4, 2.3, 2, 1.4, .2, '#ffd27a']]);
}

/** A three-tiered temple of deodar and slate, with a lake that has a round floating island: after Parashar, above Mandi. */
function temple(k) {
  const [x, z, , y] = PADS.temple;
  k.box(4.3, .5, 4.3, STONE_DARK, x, y - .3, z).box(3.7, .4, 3.7, STONE, x, y + .1, z);
  for (let i = 0; i < 5; i++) k.box(2.5 + (i % 2) * .12, .3, 2.5 + (i % 2) * .12, i % 2 ? WOOD_DARK : STONE, x, y + .5 + i * .3, z);
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(.2, 1.5, .2, WOOD_DARK, x + a * 1.65, y + .5, z + b * 1.65);
  k.roof(4.7, 1.25, SLATE, x, y + 2, z, { top: .34, trim: WOOD_DARK }).box(1.7, .85, 1.7, WOOD, x, y + 2.9, z).roof(3.1, 1, SLATE, x, y + 3.75, z, { top: .3, trim: WOOD_DARK });
  k.cyl(.62, .62, .7, WOOD, x, y + 4.55, z, { sides: 12 }).turned([[1.05, -.12], [1.12, 0], [.62, .62], [.2, 1.45], [0, 1.9]], SLATE, x, y + 5.2, z, { sides: 16, skin: 'shingle' });
  k.turned([[.16, 0], [.1, .16], [.17, .3], [.05, .5], [0, .8]], GOLD, x, y + 7, z, { sides: 8 }).box(.7, 1.1, .1, '#3b2414', x, y + .5, z + 1.32);
  const [lx, lz, , ly] = PADS.lake;
  k.turned([[3.05, -.3], [3.1, .06], [2.86, .12], [2.6, -.02]], '#a9b08a', lx, ly, lz, { sides: 30, skin: 'rock' });
  k.turned([[1, -.05], [1.02, .14], [.85, .26], [0, .3]], '#b7c25a', lx + .7, ly, lz + .35, { sides: 18, skin: 'leaf' });
  for (const a of [.2, 2.4, 4.4]) k.cone(.16, .62, '#7fa53c', lx + .7 + Math.sin(a) * .4, ly + .22, lz + .35 + Math.cos(a) * .4, { sides: 6, skin: 'leaf' });
}

/** Terraced fields: steps cut into a hillside, each with its own crop. [x, z, height of the foot, radius, steps] */
const FIELDS = [[17.9, -30.6, 3.9, 4.2, 7], [31.8, -26.4, 4, 4.2, 6], [-31.4, -20.6, 1.8, 4.8, 7]], CROPS = ['#9fd14b', '#c9d64f', '#7fbf3f', '#e4d25a', '#8fca45'];
function terraces(k) {
  for (const [x, z, y, r, steps] of FIELDS) for (let i = 0; i < steps; i++) {
    const wide = r * (1 - i / (steps + 1.4)), h = .62, bumpy = Math.sin(i * 2.1 + x) * .22;
    k.cyl(wide, wide + .14, h, p => p.y > h * .8 ? CROPS[(i * 2 + Math.round(Math.abs(x))) % CROPS.length] : '#a07a4c', x + bumpy, y + i * h, z - i * .32, { sides: 22, shade: .16, skin: 'leaf', scale: .55, wrap: false });
  }
}

/** Everything people have built on the hills, for the kit that holds what never moves. */
export function campus(k) { tower(k); hostels(k); temple(k); terraces(k); }

/** The still water of the lake by the temple. */
export function createLake({ dark }) {
  const [x, z, , y] = PADS.lake, lake = new THREE.Mesh(new THREE.CircleGeometry(2.75, 30).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { dark }, vertexShader: 'varying vec2 at; void main() { at = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float dark; varying vec2 at;
      void main() { vec3 color = mix(vec3(.03, .3, .42), vec3(.2, .62, .66), smoothstep(1.4, 2.7, length(at)) + .25 * smoothstep(1.2, -1.6, at.y)); gl_FragColor = vec4(mix(color, color * vec3(.08, .13, .32) + vec3(.01, .02, .07), dark), 1.);
      #include <colorspace_fragment>
      }`,
  }));
  lake.position.set(x, y + .03, z);
  return lake;
}
