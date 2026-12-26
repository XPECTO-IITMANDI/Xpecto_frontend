import { CREAM, GLOW, GOLD, IRON, Kit, NAVY, STONE, STONE_DARK, WOOD, WOOD_DARK, star } from './kit';
import { TAU } from './random';

// Small pieces that several buildings share. The first group adds to a kit; the second returns
// moving parts as [Kit, (mesh, seconds) => void].

export function door(k, x, y, z, { w = 1.5, h = 2.1, color = WOOD, ry = 0 } = {}) {
  k.put(x, y, z, ry, () => {
    const arch = (half, top) => [[-half, 0], [half, 0], [half, top - half * .7], [half * .72, top - half * .22], [0, top], [-half * .72, top - half * .22], [-half, top - half * .7]];
    k.slab(arch(w / 2 + .3, h + .34), .34, STONE_DARK, 0, 0, 0).slab(arch(w / 2, h), .46, color, 0, 0, .02);
    for (const at of [.24, .62]) k.box(w * .94, .13, .56, IRON, 0, h * at, .02, { round: .03 });
    k.ball(.1, GOLD, w * .28, h * .46, .3, { sides: 8 });
  });
}
export function pane(k, x, y, z, { w = .8, h = 1, ry = 0, sill = WOOD_DARK } = {}) {
  k.put(x, y, z, ry, () => {
    k.box(w + .28, h + .28, .22, sill, 0, 0, 0, { round: .06 }).box(w, h, .28, GLOW, 0, .14, 0, { round: .05, shade: .34 });
    k.box(.09, h, .34, sill, 0, .14, 0, { round: .02 }).box(w, .09, .34, sill, 0, .14 + h / 2, 0, { round: .02 }).box(w + .44, .14, .42, sill, 0, -.06, .06, { round: .04 });
  });
}
export function barrel(k, x, y, z, size = 1, lid = WOOD_DARK) {
  const s = size;
  k.turned([[0, 0], [.38 * s, 0], [.5 * s, .32 * s], [.52 * s, .55 * s], [.48 * s, .8 * s], [.38 * s, 1.1 * s], [0, 1.1 * s]], WOOD, x, y, z, { sides: 12 });
  for (const h of [.22, .84]) k.cyl(.5 * s, .5 * s, .1 * s, IRON, x, y + h * s, z, { sides: 12 });
  k.cyl(.33 * s, .33 * s, .04, lid, x, y + 1.09 * s, z, { sides: 12 });
}
export function crate(k, x, y, z, size = 1, ry = 0) {
  k.put(x, y, z, ry, () => {
    k.box(size, size, size, WOOD, 0, 0, 0, { round: .04 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(.14 * size, size * 1.04, .14 * size, WOOD_DARK, a * size * .47, -.01, b * size * .47, { round: .02 });
    for (const h of [0, .86]) k.box(size * 1.06, .15 * size, size * 1.06, WOOD_DARK, 0, h * size, 0, { round: .02 });
  });
}
export function shield(k, x, y, z, color, size = 1, ry = 0) {
  const s = size;
  k.put(x, y, z, ry, () => {
    const crest = f => [[-.72 * f, .8 * f], [0, 1 * f], [.72 * f, .8 * f], [.66 * f, -.15 * f], [0, -.95 * f], [-.66 * f, -.15 * f]].map(p => p.map(v => v * s));
    k.slab(crest(1.18), .2, GOLD, 0, 0, 0).slab(crest(.96), .3, color, 0, 0, .02);
    k.beam([-.34 * s, -.36 * s, .2], [.34 * s, .46 * s, .2], .19 * s, CREAM, { skin: 'plain' }).beam([.34 * s, -.36 * s, .2], [-.34 * s, .46 * s, .2], .19 * s, CREAM, { skin: 'plain' });
  });
}
export function banner(k, x, y, z, color, { w = .9, h = 1.9, ry = 0 } = {}) {
  k.put(x, y, z, ry, () => {
    k.box(w + .4, .14, .14, WOOD_DARK, 0, h, 0).slab([[-w / 2, .3], [0, 0], [w / 2, .3], [w / 2, h], [-w / 2, h]], .07, color, 0, 0, .04, { skin: 'cloth' });
    k.slab([[-w / 2, h - .24], [w / 2, h - .24], [w / 2, h - .1], [-w / 2, h - .1]], .1, GOLD, 0, 0, .05).slab(star(5, w * .3, w * .13), .13, GOLD, 0, h * .55, .05);
  });
}
/** Blocks standing out from a wall's corners, the usual way to finish stonework. */
export function quoins(k, x, z, y, h, size = .62, color = STONE_DARK) {
  for (let i = 0; i * .52 < h - .2; i++) k.box(size + (i % 2 ? .16 : 0), .48, size + (i % 2 ? 0 : .16), color, x, y + i * .52, z, { round: .07 });
}

export function flag(color, x, y, z, size = 1) {
  const k = new Kit();
  k.slab([[0, 0], [1.3 * size, .16 * size], [1 * size, .48 * size], [1.3 * size, .82 * size], [0, .96 * size]], .06, color, 0, 0, 0, { shade: 0, skin: 'cloth' });
  return [k, (mesh, t) => { mesh.position.set(x, y, z); mesh.rotation.y = -.35 + Math.sin(t * 2.4 + x) * .3; }];
}
export function smoke(x, y, z, color = '#ffffff', size = 1) {
  return Array.from({ length: 4 }, (_, i) => [new Kit().ball(.46 * size, color, 0, 0, 0, { shade: .16, sides: 10 }), (mesh, t) => {
    const age = (t * .3 + i / 4) % 1;
    mesh.position.set(x + (Math.sin(age * 5 + i) * .24 + age * .8) * size, y + age * 3 * size, z);
    mesh.scale.setScalar(Math.sin(Math.PI * Math.min(1, age * 1.02)) * (.55 + age * 1.1) + .001);
  }, 'puff']);
}
export function flame(x, y, z, size = 1) {
  const s = size, k = new Kit().turned([[0, 0], [.34 * s, .22 * s], [.26 * s, .6 * s], [0, 1.25 * s]], '#ff7a14', 0, 0, 0, { sides: 7, shade: 0, skin: 'plain' })
    .turned([[0, .04 * s], [.24 * s, .2 * s], [.16 * s, .5 * s], [0, .95 * s]], '#ffe45a', 0, 0, .13 * s, { sides: 7, shade: 0, skin: 'plain' });
  return [k, (mesh, t) => { mesh.position.set(x, y, z); mesh.scale.set(1, 1 + Math.sin(t * 9 + x * 3) * .16, 1); mesh.rotation.y = t * 1.4; }, 'fire'];
}
/** An iron-bound torch on a post; add `flame` at the same spot, `h` + .1 up. */
export function torch(k, x, y, z, h = 1.7) {
  k.cyl(.12, .16, h, WOOD_DARK, x, y, z, { sides: 8 }).turned([[.12, 0], [.34, .3], [.38, .42], [.26, .42]], IRON, x, y + h - .32, z, { sides: 12 });
}
export function coins(k, x, y, z, count) {
  for (let j = 0; j < count; j++) k.cyl(.4, .4, .15, j % 2 ? '#ffd94a' : GOLD, x + (j % 2 ? .05 : -.03), y + j * .155, z + (j % 3) * .03, { sides: 14, skin: 'metal' });
}
export function stairs(k, z, w, steps, color = STONE) {
  for (let i = 0; i < steps; i++) k.box(w + i * .24, (steps - i) * .22, .42, color, 0, 0, z + i * .4, { round: .05 });
}
/** Two-tier footing under a building. */
export function footing(k, w, d = w, h = .7) {
  k.box(w, h * .55, d, STONE_DARK, 0, 0, 0, { round: .14 }).box(w - .5, h, d - .5, STONE, 0, 0, 0, { round: .12 });
}
export const screen = (k, x, y, z, w, h, color = NAVY) => k.box(w, h, .2, color, x, y, z, { round: .06, shade: .1 });
export const spokes = (count, draw) => { for (let i = 0; i < count; i++) draw(i * TAU / count, i); };
