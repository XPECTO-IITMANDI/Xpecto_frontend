import * as THREE from 'three';
import { SAND, SHEET, SHEET_DARK, WALL, arc } from './campus';
import { CREAM, GLOW, GOLD, IRON, Kit, NAVY, PLASTER, SANDSTONE, STONE, STONE_DARK, WOOD, WOOD_DARK, star } from './kit';
import { banner, barrel, coins, crate, door, flag, flame, footing, pane, quoins, shield, smoke, spokes, stairs, torch } from './props';
import { TAU } from './random';

/**
 * Each function fills `k` with one building's fixed shapes, facing +z, and returns its height
 * and any `moving` parts as [Kit, (mesh, seconds) => void, glows?].
 */
function campusHall(k) {
  const R = [2.75, 4], SILL = '#d5dce6', rad = degrees => degrees * Math.PI / 180;
  k.cyl(4.55, 4.75, .5, STONE_DARK, 0, 0, 0, { sides: 40 }).cyl(4.35, 4.4, .75, STONE, 0, 0, 0, { sides: 40 });
  // The round lawn in the middle, with a path across it.
  k.cyl(2.72, 2.72, .1, '#79c23a', 0, .74, 0, { sides: 32, skin: 'leaf', shade: 0 }).box(.8, .06, 3.4, '#ecca8d', 0, .8, .4, { skin: 'rock' }).ring(2.62, .08, SAND, 0, .86, 0, { rx: Math.PI / 2, sides: 36 });
  // The long curved block at the back, three floors high, and two lower wings that reach round to the front.
  const wing = (from, to, floors, accent) => {
    const h = floors * .95, a = rad(from), b = rad(to), n = Math.round((to - from) / 11);
    arc(k, R[0], R[1], h + .12, a, b, WALL, 0, .7, 0);
    for (let f = 0; f < floors; f++) {
      arc(k, R[0] - .05, R[1] + .05, .5, a + .06, b - .06, GLOW, 0, .98 + f * .95, 0, { shade: .3 });
      if (f) arc(k, R[0] - .1, R[1] + .1, .1, a, b, SILL, 0, .7 + f * .95, 0);
      for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; k.box(.16, .56, R[1] - R[0] + .24, i % 3 ? WALL : accent, Math.sin(t) * (R[0] + R[1]) / 2, .95 + f * .95, Math.cos(t) * (R[0] + R[1]) / 2, { ry: t, shade: 0 }); }
    }
    arc(k, R[0] - .32, R[1] + .32, .14, a - .05, b + .05, SHEET_DARK, 0, .78 + h, 0, { skin: 'metal' }).put(0, 0, 0, 0, () => arc(k, R[0] - .3, R[1] + .3, .06, a - .05, b + .05, SHEET, 0, .9 + h, 0, { skin: 'metal', crown: .34 }));
    // Raised seams run across the metal roof.
    for (let i = 0; i <= n * 2; i++) { const t = a + (b - a) * i / n / 2, at = (r, y) => [Math.sin(t) * r, y, Math.cos(t) * r]; k.beam(at(R[0] - .3, .99 + h), at(3.375, 1.32 + h), .06, SHEET_DARK, { skin: 'metal' }).beam(at(3.375, 1.32 + h), at(R[1] + .3, .99 + h), .06, SHEET_DARK, { skin: 'metal' }); }
    for (const t of [a, b]) k.box(.5, h + .5, R[1] - R[0] + .5, accent, Math.sin(t) * 3.375, .7, Math.cos(t) * 3.375, { ry: t, shade: .1 });
  };
  wing(98, 262, 3, SAND); wing(40, 86, 2, '#ffd27a'); wing(274, 320, 2, '#ffd27a');
  // The auditorium in front: a drum behind white columns, under a wide disc.
  const z = 2.7, r = 1.95;
  k.cyl(r + .25, r + .35, .3, STONE_DARK, 0, .5, z, { sides: 36 }).cyl(r, r, 2.75, SAND, 0, .7, z, { sides: 36, shade: .12 }).cyl(r + .03, r + .03, .8, GLOW, 0, 2.35, z, { sides: 36, shade: .2 }).cyl(r + .1, r + .1, .16, WALL, 0, 2.2, z, { sides: 36 });
  spokes(16, a => { if (Math.cos(a) < .9) k.cyl(.13, .15, 2.7, WALL, Math.sin(a) * (r + .22), .75, z + Math.cos(a) * (r + .22), { sides: 9, shade: .05 }); });
  k.cyl(r + .34, r + .3, .22, WALL, 0, 3.4, z, { sides: 36 }).turned([[0, 0], [r + .72, 0], [r + .84, .13], [r + .62, .28], [r * .55, .66], [0, .8]], SHEET, 0, 3.6, z, { sides: 36, skin: 'metal', shade: .1 });
  spokes(18, a => k.beam([Math.sin(a) * (r + .6), 3.9, z + Math.cos(a) * (r + .6)], [Math.sin(a) * .5, 4.37, z + Math.cos(a) * .5], .07, SHEET_DARK, { skin: 'metal' }));
  k.turned([[.55, 0], [.5, .16], [.2, .3], [.26, .5], [0, 1]], GOLD, 0, 4.32, z, { sides: 14 });
  // The way in, under the festival's star.
  k.box(2.1, 2.2, .5, WALL, 0, .7, z + r - .08, { round: .08, shade: .08 }).box(2.4, .22, .8, SHEET, 0, 2.86, z + r, { skin: 'metal' });
  door(k, 0, .72, z + r + .2, { w: 1.25, h: 1.7, color: '#a5561f' }); k.slab(star(5, .52, .23), .2, GOLD, 0, 3.42, z + r + .22);
  for (let i = 0; i < 4; i++) k.box(2.3 + i * .24, .74 - i * .19, .36, STONE, 0, 0, z + r + .5 + i * .32, { round: .05 });
  for (const s of [-1, 1]) { banner(k, s * 2.05, 1, z + 1.55, '#2f74ea', { ry: s * .85, h: 2 }); torch(k, s * 1.75, .1, z + r + 1, 1.8); for (const [x, y] of [[1.5, -.7], [1.7, .7]]) k.ball(.42, '#3f9a3c', s * x, 1.25, y - .6, { skin: 'leaf', sides: 9 }).cyl(.07, .09, .4, WOOD_DARK, s * x, .8, y - .6, { sides: 6 }); }
  k.pole(4.6, 0, .8, -.7);
  return { height: 7.4, label: 6.9, moving: [flag('#ff7d1f', 0, 4.4, -.7, 1.25), flame(1.75, 1.95, z + r + 1, .7), flame(-1.75, 1.95, z + r + 1, .7)] };
}

function arena(k) {
  const wall = [[4.9, 0], [4.75, .4], [4.6, 2.9], [4.85, 3], [4.85, 3.35], [4.05, 3.35], [4.05, 2.6], [3.6, 2.6], [3.55, 2], [3.15, 2], [3.1, 1.35], [0, 1.35]];
  const reach = p => Math.hypot(p.x, p.z);
  k.turned(wall, SANDSTONE, 0, 0, 0, { sides: 30, shade: .3 });
  k.cyl(3.14, 3.14, .1, '#f6d687', 0, 1.33, 0, { sides: 30, shade: 0, skin: 'rock' });
  // Red seats and a crowd.
  k.turned([[3.62, 2.02], [3.62, 2.68], [3.98, 2.68]], '#f0473d', 0, 0, 0, { sides: 30, skin: 'cloth', shade: 0 }).turned([[3.16, 1.4], [3.16, 2.08], [3.52, 2.08]], '#ff5b4d', 0, 0, 0, { sides: 30, skin: 'cloth', shade: 0 });
  spokes(26, (a, i) => { if (Math.cos(a) < .8) k.ball(.2, ['#ffd9b0', '#c98d5e', '#f1b98a'][i % 3], Math.sin(a) * 3.78, 2.95, Math.cos(a) * 3.78, { sides: 7 }).cyl(.15, .22, .34, ['#2f74ea', '#ffc62b', '#ffffff', '#5cbf22'][i % 4], Math.sin(a) * 3.78, 2.6, Math.cos(a) * 3.78, { sides: 7 }); });
  spokes(14, a => {
    const b = a + TAU / 28, x = Math.sin(b), z = Math.cos(b);
    k.box(.7, 3.6, .7, STONE, x * 4.72, 0, z * 4.72, { ry: b }).box(.95, .3, .95, STONE_DARK, x * 4.72, 3.5, z * 4.72, { ry: b }).ball(.24, GOLD, x * 4.72, 3.98, z * 4.72, { sides: 10 });
    if (Math.cos(a) < .97) k.slab([[-.5, 0], [.5, 0], [.5, 1.2], [.28, 1.6], [0, 1.72], [-.28, 1.6], [-.5, 1.2]], .2, NAVY, Math.sin(a) * 4.62, .5, Math.cos(a) * 4.62, { ry: a, shade: 0 });
  });
  for (const x of [-1.65, 1.65]) {
    k.box(1.6, 4.1, 1.7, STONE, x, 0, 4.7).box(1.9, .5, 2, STONE_DARK, x, 0, 4.7).box(1.95, .36, 2.05, STONE_DARK, x, 4, 4.7).roof(2.5, 1.7, '#f0473d', x, 4.5, 4.7, { trim: GOLD });
    banner(k, x, 1.3, 5.6, '#2f74ea', { w: .8, h: 2 });
  }
  k.box(2.2, 1.1, 1.3, STONE, 0, 2.7, 4.8).slab(star(5, .5, .22), .2, GOLD, 0, 3.25, 5.55); door(k, 0, 0, 5.25, { w: 1.6, h: 2.2, color: WOOD_DARK });
  // Two training robots trade punches on the sand, with a spark where each one lands.
  const jab = beat => { const at = beat % 1; return at < .3 ? Math.sin(at / .3 * Math.PI) : 0; }, moving = [];
  for (const [x, color, face] of [[-1.45, '#2f74ea', 1], [1.45, '#f0473d', -1]]) {
    const k = new Kit();
    for (const z of [-.5, .5]) k.box(1.3, .5, .42, '#4a5474', 0, .02, z, { round: .2 }).cyl(.2, .2, .1, GOLD, -.35, .27, z + .2, { rx: Math.PI / 2, sides: 10 }).cyl(.2, .2, .1, GOLD, .35, .27, z + .2, { rx: Math.PI / 2, sides: 10 });
    k.box(1.35, 1.25, 1.15, color, 0, .47, 0, { round: .22, skin: 'metal' }).box(1, .8, .9, '#eef1f8', 0, 1.72, 0, { round: .2, skin: 'metal' }).box(.16, .28, .7, '#40e0ff', .46, 2, 0, { shade: 0 });
    k.beam([.5, 1.22, .55], [1.15, 1.37, .3], .28, IRON).ball(.3, GOLD, 1.2, 1.4, .28, { skin: 'metal', sides: 10 }).cyl(.05, .05, .4, IRON, 0, 2.52, 0, { sides: 6 }).ball(.15, '#ff5b4d', 0, 2.97, 0, { sides: 8 });
    moving.push([k, (mesh, t) => {
      const beat = t * .8, hit = jab(beat + (face > 0 ? 0 : .5)), taken = jab(beat + (face > 0 ? .42 : -.08));
      mesh.position.set(x * 1.12 + face * (hit * .5 - taken * .28), 1.38 + Math.abs(Math.sin(t * 5 + x)) * .06, Math.sin(t * .9) * .25);
      mesh.rotation.set(0, (face > 0 ? 0 : Math.PI) + Math.sin(t * 1.3 + x) * .16 - hit * .3, taken * .16 - hit * .08);
    }]);
  }
  moving.push([new Kit().slab(star(6, .62, .26), .12, '#fff3a0', 0, 0, 0, { shade: 0, skin: 'plain' }), (mesh, t) => {
    const beat = t * .8 % .5; mesh.position.set(0, 2.95, .9); mesh.rotation.set(-.6, 0, t * 5); mesh.scale.setScalar(Math.max(.001, 1 - Math.abs(beat - .17) * 11));
  }, 'fire']);
  for (const [x, z, color] of [[-3.5, -3.3, '#2f74ea'], [3.5, -3.3, '#f0473d'], [0, -4.8, GOLD]]) { k.pole(2.6, x, 3.2, z); moving.push(flag(color, x, 4.8, z, 1.05)); }
  return { height: 6.4, moving };
}

function workshop(k) {
  footing(k, 7.2, 6.2, .7);
  k.box(5, 2.7, 4.4, WOOD, -.4, .7, -.3);
  for (const x of [-2.8, 2]) for (const z of [-2.4, 1.8]) { quoins(k, x, z, .7, .9, .7); k.box(.52, 3, .52, WOOD_DARK, x, .7, z); }
  k.gable(6.6, 2.6, 5.6, '#11b3a4', -.4, 3.5, -.3, { wall: WOOD });
  k.cyl(.62, .62, .3, GOLD, -.4, 4.55, 2.2, { rx: Math.PI / 2 }).cyl(.44, .44, .36, GLOW, -.4, 4.55, 2.2, { rx: Math.PI / 2, shade: 0 });
  // Brick chimney with a furnace.
  k.box(1.7, 1.6, 1.7, STONE_DARK, 3, 0, -1.4).box(1.3, 5.6, 1.3, STONE, 3, 1.4, -1.4).box(1.65, .45, 1.65, STONE_DARK, 3, 6.8, -1.4).box(.9, .8, .2, '#ff8a1f', 3, .35, -.52, { shade: .4 });
  door(k, -1.4, .7, 1.95, { w: 1.5, h: 2, color: '#6a3d1c' }); pane(k, .85, 1.55, 1.95, { w: .85, h: .95 });
  // Anvil, tools, crates and barrels in the yard.
  k.cyl(.45, .55, .7, WOOD_DARK, 2.3, .6, 2.5, { sides: 10 }).box(1.35, .3, .55, IRON, 2.3, 1.45, 2.5).box(.55, .26, .4, IRON, 2.3, 1.25, 2.5).cone(.2, .5, IRON, 3, 1.6, 2.5, { rz: -Math.PI / 2, sides: 8 });
  k.beam([2, 1.8, 2.5], [2.5, 2.6, 2.7], .12, WOOD).box(.55, .32, .32, IRON, 2.5, 2.5, 2.7, { rz: -.5 });
  crate(k, 3.7, 0, 1.1, 1.15, .2); crate(k, 3.6, 1.18, 1.1, .8, -.25); barrel(k, -3.9, 0, 1.6, 1.05); barrel(k, -3.8, 0, .4, .9);
  k.beam([-3.6, 0, 2.6], [-2.4, .1, 3.3], .34, WOOD_DARK, { skin: 'rock' }).beam([-3.7, .1, 3.1], [-2.5, .3, 3], .32, WOOD, { skin: 'rock' });
  const gear = (r, teeth) => { const g = new Kit().cyl(r, r, .34, GOLD, 0, 0, -.17, { rx: Math.PI / 2, sides: 22 }).cyl(r * .55, r * .55, .4, WOOD_DARK, 0, 0, -.2, { rx: Math.PI / 2, sides: 16 }).cyl(r * .24, r * .24, .48, IRON, 0, 0, -.24, { rx: Math.PI / 2, sides: 12 }); spokes(teeth, a => g.box(r * .34, r * .34, .32, GOLD, Math.sin(a) * r * 1.08, Math.cos(a) * r * 1.08 - r * .17, 0, { round: .05 })); return g; };
  return { height: 7.8, moving: [
    [gear(1.1, 10), (mesh, t) => { mesh.position.set(1.95, 4.9, 2.75); mesh.rotation.z = t * .7; }],
    [gear(.66, 8), (mesh, t) => { mesh.position.set(3.05, 3.65, 2.7); mesh.rotation.z = -t * 1.2 + .3; }], ...smoke(3, 7.4, -1.4)] };
}

function stage(k) {
  k.box(8, 1.1, 5.4, WOOD_DARK, 0, 0, 0).box(8.2, .26, 5.6, WOOD, 0, 1.05, 0);
  for (let i = 0; i < 9; i++) k.cyl(.17, .17, .16, GLOW, -3.6 + i * .9, .55, 2.74, { rx: Math.PI / 2, sides: 10, shade: 0 });
  k.box(7, 4.6, .4, '#5a1aa8', 0, 1.2, -2.1);
  for (let i = 0; i < 9; i++) k.cyl(.36, .46, 4.5, i % 2 ? '#8b32e0' : '#a54bf2', -3 + i * .75, 1.25, -1.8, { sides: 10, skin: 'cloth' });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.cyl(.3, .5, 4.6 - i * .5, '#f0473d', s * (3 - i * .42), 1.25 + i * .5, -1.35, { sides: 9, skin: 'cloth' });
  // Truss with a tiled canopy.
  for (const s of [-1, 1]) {
    for (const [dx, dz] of [[-.26, -.26], [.26, -.26], [-.26, .26], [.26, .26]]) k.box(.16, 5.8, .16, IRON, s * 3.8 + dx, 1.2, -1.1 + dz);
    for (let i = 0; i < 5; i++) k.beam([s * 3.8 - .26, 1.5 + i * 1.05, -.84], [s * 3.8 + .26, 2.5 + i * 1.05, -.84], .1, IRON);
    k.box(1.3, 1.5, 1.2, '#39425f', s * 3.35, 1.3, 1.2, { round: .1 }).box(1.15, 1.2, 1.05, '#39425f', s * 3.35, 2.8, 1.2, { round: .1 });
    for (const [y, r] of [[2.05, .46], [3.4, .36]]) k.cyl(r, r, .1, IRON, s * 3.35, y, 1.78, { rx: Math.PI / 2 }).cyl(r * .55, r * .55, .16, GOLD, s * 3.35, y, 1.78, { rx: Math.PI / 2 });
  }
  k.gable(9, 1.7, 3.4, '#8b32e0', 0, 7, -1.1, { wall: '#5a1aa8', trim: GOLD });
  k.slab(star(5, 1.15, .52), .3, GOLD, 0, 8.1, 1).slab(star(5, .75, .34), .4, '#fff3b0', 0, 8.1, 1.02, { shade: 0 });
  [['#ffd23e', -2.4], ['#ff5fa8', -.8], ['#4fd5ff', .8], ['#8dea4a', 2.4]].forEach(([color, x]) => k.turned([[.2, .5], [.42, 0], [.3, .04], [0, .1]], IRON, x, 6.2, .2, { rx: .45, sides: 12 }).cyl(.34, .34, .05, color, x, 6.2, .22, { rx: .45, sides: 12, shade: 0 }));
  k.cyl(.05, .05, 1.5, IRON, 0, 1.3, 1.1, { sides: 6 }).ball(.22, NAVY, 0, 2.9, 1.1, { sides: 10 }).cyl(.4, .46, .12, IRON, 0, 1.3, 1.1);
  k.cyl(.95, .95, .85, '#f0473d', -1.4, 1.3, -.5).cyl(1, 1, .14, GOLD, -1.4, 2.08, -.5).cyl(.86, .86, .1, CREAM, -1.4, 2.16, -.5).cyl(.55, .55, .55, '#f0473d', -.3, 1.9, -.9).cyl(.55, .55, .06, CREAM, -.3, 2.46, -.9);
  for (const x of [-2.4, .4]) k.cyl(.04, .04, 1.7, IRON, x, 1.3, -.8, { sides: 6 }).cyl(.6, .6, .06, GOLD, x, 2.95, -.8, { rz: .15 });
  k.box(1.7, .4, .7, WOOD, 0, 0, 3.1).box(1.7, .75, .5, WOOD, 0, 0, 2.7);
  const beam = side => [new Kit().cone(.95, 6.4, '#fff3b0', 0, -6.4, 0, { shade: 0 }), (mesh, t) => { mesh.position.set(side * 3, 6.6, 0); mesh.rotation.set(.2, 0, side * -.32 + Math.sin(t * 1.3 + side) * .26); }, true];
  const note = i => [new Kit().ball(.24, ['#ffd23e', '#ff5fa8', '#4fd5ff'][i], 0, 0, 0, { sx: 1.25, shade: 0, sides: 10 }).box(.1, .85, .1, ['#ffd23e', '#ff5fa8', '#4fd5ff'][i], .24, 0, 0, { shade: 0 }).box(.4, .16, .1, ['#ffd23e', '#ff5fa8', '#4fd5ff'][i], .4, .74, 0, { shade: 0 }), (mesh, t) => {
    const age = (t * .28 + i / 3) % 1; mesh.position.set(-2 + i * 2 + Math.sin(age * 7) * .35, 3 + age * 5.6, 1.4 + age); mesh.scale.setScalar(Math.sin(age * Math.PI) * 1.15 + .001);
  }];
  return { height: 9.6, moving: [beam(-1), beam(1), note(0), note(1), note(2)] };
}

function camp(k) {
  const tent = (x, z, r, h, a, b, ry = 0) => k.put(x, 0, z, ry, () => {
    k.cyl(r * 1.12, r * 1.18, .24, WOOD, 0, 0, 0, { sides: 16 });
    k.turned([[r, .2], [r * .98, .9], [r * 1.12, .85], [r * .62, h * .5], [r * .26, h * .82], [.05, h]], p => Math.floor((Math.atan2(p.x, p.z) + Math.PI) / TAU * 16) % 2 ? a : b, 0, 0, 0, { sides: 16, skin: 'cloth', shade: .28 });
    spokes(16, (turn, i) => k.ball(.2, i % 2 ? a : b, Math.sin(turn + TAU / 32) * r * 1.09, .84, Math.cos(turn + TAU / 32) * r * 1.09, { sides: 7, sy: 1.2, shade: 0 }));
    k.slab([[-.62, 0], [.62, 0], [.3, 1.25], [0, 1.65], [-.3, 1.25]], .24, '#3a1f66', 0, .22, r * .93, { rx: -.12, shade: 0 });
    for (const s of [-1, 1]) k.beam([s * .7, .22, r * 1.03], [s * .08, 1.95, r * .76], .16, GOLD, { shade: 0 });
    k.pole(.9, 0, h - .1, 0);
  });
  tent(-1.9, -1.4, 2.3, 4.9, '#7a4ef0', CREAM, .15); tent(2.4, -1.7, 1.9, 4.1, '#ff8a2b', CREAM, -.2); tent(2.1, 2, 1.55, 3.3, '#2f8ff0', CREAM, -.35);
  // Campfire with a pot, log seats and packs.
  for (let i = 0; i < 9; i++) k.ball(.26, STONE_DARK, -1.6 + Math.sin(i * TAU / 9) * .95, .1, 2.6 + Math.cos(i * TAU / 9) * .95, { sides: 7, skin: 'rock' });
  for (let i = 0; i < 3; i++) k.beam([-1.6 - Math.sin(i * 2.1) * .7, .15, 2.6 - Math.cos(i * 2.1) * .7], [-1.6 + Math.sin(i * 2.1) * .3, .7, 2.6 + Math.cos(i * 2.1) * .3], .24, WOOD_DARK, { skin: 'rock' });
  for (const s of [-1, 1]) k.beam([-1.6 + s * 1.05, 0, 2.6], [-1.6 + s * .85, 2, 2.6], .14, WOOD_DARK);
  k.beam([-2.6, 1.95, 2.6], [-.6, 1.95, 2.6], .13, WOOD_DARK).turned([[0, 0], [.42, .1], [.5, .42], [.4, .66], [.46, .74]], '#4a5474', -1.6, 1.12, 2.6, { sides: 14, skin: 'metal' });
  k.beam([-3.9, .35, 2.2], [-3.5, .35, 3.7], .62, WOOD, { skin: 'plank' }); crate(k, 4.1, 0, .5, .85, .3); barrel(k, -4.2, 0, .6, .85);
  k.ball(.55, '#5cbf22', .2, .3, 3.5, { sx: 1.3, sy: .8, skin: 'cloth' }).ball(.3, '#ff8a2b', .2, .85, 3.5, { sx: 1.7, skin: 'cloth' });
  return { height: 5.9, moving: [flame(-1.6, .3, 2.6, 1.05), flag('#ffc62b', -1.9, 4.95, -1.4, .8), flag('#f0473d', 2.4, 4.15, -1.7, .7), ...smoke(-1.6, 2, 2.6, '#ffffff', .6)] };
}

function gate(k) {
  for (const s of [-1, 1]) {
    k.cyl(1.55, 1.8, 4.9, STONE, s * 3, 0, 0).cyl(1.95, 2.05, .6, STONE_DARK, s * 3, 0, 0).cyl(1.95, 1.6, .55, STONE_DARK, s * 3, 4.6, 0);
    spokes(9, a => k.box(.62, .62, .5, STONE, s * 3 + Math.sin(a) * 1.68, 5.12, Math.cos(a) * 1.68, { ry: a, round: .08 }));
    k.cyl(1.2, 1.3, 1.2, PLASTER, s * 3, 5.1, 0).spire(1.95, 2.8, '#2f74ea', s * 3, 6.3, 0);
    pane(k, s * 3, 2.6, 1.62, { w: .55, h: .95, sill: STONE_DARK });
    banner(k, s * 3, 1, 1.86, '#ffb81f', { w: .9, h: 1.5 });
    torch(k, s * 1.55, 0, 2, 1.8);
    // Doors stand open.
    k.put(s * 1.42, 0, .6, s * .5, () => { k.box(.26, 3.1, 1.6, WOOD, 0, 0, .7); for (const y of [.6, 2]) k.box(.34, .16, 1.62, IRON, 0, y, .7, { round: .03 }); });
  }
  k.box(4, 1.5, 1.9, STONE, 0, 3.3, 0).box(4.2, .34, 2.2, STONE_DARK, 0, 4.72, 0);
  for (let i = 0; i < 4; i++) k.box(.62, .5, .5, STONE, -1.35 + i * .9, 5.05, .8, { round: .07 });
  // The sign over the arch looks like a check-in code.
  k.box(2.9, 2.9, .3, GOLD, 0, 3.2, 1.05, { round: .14 }).box(2.5, 2.5, .36, '#fffaf0', 0, 3.4, 1.06, { shade: 0 });
  ['1110111', '1010101', '1110111', '0001000', '1110101', '1010010', '1110111'].forEach((row, r) => [...row].forEach((on, c) => { if (on === '1') k.box(.29, .29, .1, NAVY, -.93 + c * .31, 5.42 - r * .31, 1.26, { round: .02, shade: 0 }); }));
  k.box(3.1, .2, 1.2, WOOD_DARK, 0, 0, .4);
  // The name hangs between the towers, clear of the square behind.
  return { height: 9.2, label: 5.4, moving: [flame(-1.55, 1.9, 2, .75), flame(1.55, 1.9, 2, .75), flag('#ffc62b', -3, 9.3, 0, .8), flag('#ffc62b', 3, 9.3, 0, .8)] };
}

function treasury(k) {
  k.cyl(4, 4.2, .5, STONE_DARK, 0, 0, 0, { sides: 8 }).cyl(3.6, 3.7, .55, STONE, 0, .42, 0, { sides: 8 }); k.put(0, 0, 0, 0, () => stairs(k, 3.4, 2, 4));
  k.cyl(2.5, 2.6, 2.8, SANDSTONE, 0, .95, 0, { sides: 8 });
  spokes(8, a => { const b = a + TAU / 16, x = Math.sin(b) * 3.1, z = Math.cos(b) * 3.1; k.cyl(.27, .32, 2.7, '#fff3da', x, 1, z, { sides: 12 }).cyl(.44, .44, .24, GOLD, x, .95, z, { sides: 12 }).cyl(.46, .36, .26, GOLD, x, 3.5, z, { sides: 12 }); });
  k.cyl(3.6, 3.6, .5, STONE, 0, 3.75, 0, { sides: 8 }).cyl(3.75, 3.6, .24, GOLD, 0, 4.2, 0, { sides: 8 });
  k.turned([[2.95, 0], [2.95, .3], [2.8, 1], [2.3, 1.85], [1.5, 2.5], [.6, 2.85], [0, 2.9]], '#ffbe1c', 0, 4.4, 0, { sides: 24, skin: 'shingle', shade: .3 });
  spokes(8, a => { let last = null; for (const [r, y] of [[2.98, 4.7], [2.82, 5.42], [2.33, 6.27], [1.52, 6.93], [.6, 7.28]]) { const at = [Math.sin(a) * r, y, Math.cos(a) * r]; if (last) k.beam(last, at, .17, '#fff0b8', { shade: 0, skin: 'metal' }); last = at; } });
  k.cyl(.6, .75, .7, STONE, 0, 7.1, 0).cyl(.8, .8, .2, GOLD, 0, 7.75, 0);
  // The vault door.
  k.cyl(1.35, 1.35, .3, STONE_DARK, 0, 2.3, 2.3, { rx: Math.PI / 2 }).cyl(1.12, 1.12, .3, IRON, 0, 2.3, 2.5, { rx: Math.PI / 2 }).ring(1.12, .15, GOLD, 0, 2.3, 2.82).ring(.45, .09, GOLD, 0, 2.3, 2.95).ball(.16, GOLD, 0, 2.3, 2.95);
  spokes(4, a => k.beam([0, 2.3, 2.95], [Math.sin(a) * .62, 2.3 + Math.cos(a) * .62, 2.95], .11, GOLD)); spokes(8, a => k.ball(.09, GOLD, Math.sin(a) * .85, 2.3 + Math.cos(a) * .85, 2.82, { sides: 6 }));
  [[-3.1, 3.1, 4], [-2.4, 3.8, 6], [-3.7, 2.4, 3], [2.8, 3.4, 5], [3.5, 2.7, 7], [3.2, 3.9, 3], [2.2, 4.1, 2]].forEach(([x, z, n]) => coins(k, x, 0, z, n));
  // An open chest of gems.
  k.put(-4.1, 0, .9, -.8, () => { k.box(1.7, .9, 1.1, WOOD, 0, 0, 0).box(1.8, .16, 1.2, GOLD, 0, .8, 0).box(.4, .45, .2, GOLD, 0, .45, .55).put(0, .95, -.5, 0, () => k.box(1.7, 1, .4, WOOD, 0, 0, -.1, { rx: -.35 })); for (let i = 0; i < 7; i++) k.gem(.24, ['#ff4d5e', '#38d97e', '#3fa8ff', '#ffd94a'][i % 4], -.6 + i * .2, 1.05 + (i % 2) * .1, (i % 3) * .2 - .2); });
  const coin = new Kit().cyl(.95, .95, .26, GOLD, 0, 0, -.13, { rx: Math.PI / 2, sides: 26, shade: .12 }).ring(.86, .1, '#ffe07a', 0, 0, 0, { skin: 'metal' }).slab(star(5, .58, .26), .4, '#fff0b0', 0, 0, 0, { shade: 0 });
  return { height: 10, moving: [[coin, (mesh, t) => { mesh.position.set(0, 9.1 + Math.sin(t * 1.8) * .16, 0); mesh.rotation.y = t * 1.5; }]] };
}

function castle(k) {
  footing(k, 7.4, 7.4, .8); stairs(k, 3.6, 2.2, 3);
  k.box(5, 3.8, 5, STONE, 0, .7, 0).box(5.4, .4, 5.4, STONE_DARK, 0, 4.2, 0).battlement(5.4, STONE, 0, 4.6, 0, 5);
  k.box(3, 3, 3, PLASTER, 0, 4.4, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(.5, 3, .5, STONE_DARK, x * 1.4, 4.4, z * 1.4);
  k.box(3.5, .34, 3.5, STONE_DARK, 0, 7.3, 0).roof(4.5, 3, '#2f80ee', 0, 7.7, 0, { trim: GOLD }).ball(.26, GOLD, 0, 10.8, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    k.cyl(1.05, 1.2, 5.2, STONE, x * 2.8, .3, z * 2.8).cyl(1.35, 1.08, .5, STONE_DARK, x * 2.8, 5.1, z * 2.8).cyl(1.36, 1.36, .5, STONE, x * 2.8, 5.55, z * 2.8).spire(1.6, 2.5, '#2f80ee', x * 2.8, 6.2, z * 2.8);
    if (z > 0) pane(k, x * 2.8, 3, 3.86, { w: .4, h: .85, sill: STONE_DARK });
  }
  door(k, 0, .7, 2.55, { w: 1.6, h: 2.2 }); shield(k, 0, 4.7, 2.85, '#2f74ea', .95);
  pane(k, 0, 5.5, 1.52, { w: .75, h: 1 }); pane(k, 1.52, 5.5, 0, { w: .75, h: 1, ry: Math.PI / 2 }); pane(k, -1.52, 5.5, 0, { w: .75, h: 1, ry: -Math.PI / 2 });
  banner(k, 2.56, 1.4, 0, '#2f74ea', { w: 1.2, h: 2.4, ry: Math.PI / 2 }); banner(k, -2.56, 1.4, 0, '#2f74ea', { w: 1.2, h: 2.4, ry: -Math.PI / 2 });
  torch(k, 1.5, .6, 3.6, 1.6); torch(k, -1.5, .6, 3.6, 1.6);
  return { height: 11.2, moving: [flame(1.5, 2.2, 3.6, .7), flame(-1.5, 2.2, 3.6, .7), flag('#ffc62b', -2.8, 8.75, 2.8, .85), flag('#ffc62b', 2.8, 8.75, 2.8, .85)] };
}

function signalTower(k) {
  k.cyl(3, 3.2, .6, STONE_DARK, 0, 0, 0, { sides: 8 }).cyl(2.6, 2.8, .5, STONE, 0, .5, 0, { sides: 8 });
  const leg = (x, z, y) => [x * (1.75 - y * .1), y, z * (1.75 - y * .1)];
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.beam(leg(x, z, .9), leg(x, z, 6), .46, WOOD);
  for (let level = 0; level < 2; level++) for (const s of [-1, 1]) {
    const a = 1.2 + level * 2.3, b = a + 2.1;
    k.beam(leg(-1, s, a), leg(1, s, b), .22, WOOD_DARK).beam(leg(1, s, a), leg(-1, s, b), .22, WOOD_DARK).beam(leg(s, -1, a), leg(s, 1, b), .22, WOOD_DARK).beam(leg(s, 1, a), leg(s, -1, b), .22, WOOD_DARK).beam(leg(-1, s, b), leg(1, s, b), .28, WOOD_DARK).beam(leg(s, -1, b), leg(s, 1, b), .28, WOOD_DARK);
  }
  k.box(4, .4, 4, WOOD_DARK, 0, 5.8, 0);
  for (const s of [-1, 1]) { k.box(3.9, .85, .2, '#ff4f9a', 0, 6.2, s * 1.9, { skin: 'plank' }).box(.2, .85, 3.9, '#ff4f9a', s * 1.9, 6.2, 0, { skin: 'plank' }).box(4.1, .16, .34, GOLD, 0, 7, s * 1.9).box(.34, .16, 4.1, GOLD, s * 1.9, 7, 0); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(.3, 2.5, .3, WOOD, x * 1.7, 6.2, z * 1.7);
  k.box(4, .26, 4, WOOD_DARK, 0, 8.5, 0).roof(5.2, 2.3, '#ff5fa8', 0, 8.95, 0, { trim: GOLD }).ball(.26, GOLD, 0, 11.3, 0);
  // The loudhailer.
  k.turned([[.24, 0], [.34, .6], [.6, 1.3], [1.15, 1.9], [1.2, 2]], GOLD, 0, 7.75, .5, { rx: Math.PI / 2 }).turned([[.2, .4], [1.1, 1.94]], '#7a3d00', 0, 7.75, .52, { rx: Math.PI / 2 }).cyl(.12, .16, .9, IRON, 0, 6.6, .9, { sides: 8 });
  for (let i = 0; i < 12; i++) k.box(1, .13, .16, WOOD, 0, .9 + i * .44, 2.15 - i * .045, { round: .03 });
  for (const s of [-1, 1]) k.beam([s * .5, .5, 2.22], [s * .5, 6.1, 1.62], .14, WOOD_DARK);
  barrel(k, -2.4, .5, 1.6, .85); crate(k, 2.3, .5, 1.5, .85, .4);
  const rings = [0, 1, 2].map(i => [new Kit().ring(.85, .1, '#ffe88a', 0, 0, 0, { shade: 0 }), (mesh, t) => { const age = (t * .5 + i / 3) % 1; mesh.position.set(0, 7.75, 2.7 + age * 2.4); mesh.scale.setScalar((.7 + age) * (age > .85 ? (1 - age) / .15 : 1) + .001); }]);
  return { height: 11.8, moving: rings };
}

function altar(k) {
  k.cyl(3.7, 3.9, .5, STONE_DARK, 0, 0, 0, { sides: 8 }).cyl(3.1, 3.3, .5, STONE, 0, .45, 0, { sides: 8 }).cyl(2.1, 2.3, .8, SANDSTONE, 0, .9, 0, { sides: 8 }).cyl(2.2, 2.1, .24, GOLD, 0, 1.65, 0, { sides: 8 });
  spokes(8, a => k.gem(.24, '#46e0ff', Math.sin(a) * 2.25, 1.3, Math.cos(a) * 2.25));
  // A caped champion in a crested helmet, chest up.
  k.turned([[1.65, 0], [1.45, .6], [1, 1.7], [.7, 2.2]], '#f0473d', 0, 1.85, -.3, { sides: 14, skin: 'cloth' }).turned([[.95, 0], [1.05, .5], [1.15, 1.2], [.75, 1.8], [.45, 2]], '#3d8bff', 0, 1.85, 0, { sides: 16, skin: 'metal' });
  k.box(1.1, .3, .5, GOLD, 0, 2.2, .85).slab(star(5, .36, .16), .2, GOLD, 0, 3.05, 1.08);
  for (const s of [-1, 1]) k.ball(.62, GOLD, s * 1.12, 3.5, 0, { sy: .8 }).ball(.34, '#ffd0a0', s * 1.4, 2.7, .55, { sides: 10 });
  k.ball(.98, '#ffd0a0', 0, 4.65, .08, { shade: .12 }).turned([[1.08, 0], [1.1, .3], [.95, .85], [.5, 1.22], [0, 1.3]], '#dfe6f4', 0, 4.62, 0, { sides: 18, skin: 'metal' }).cyl(1.14, 1.14, .26, GOLD, 0, 4.58, 0).box(.24, .8, .24, GOLD, 0, 4.1, 1.02);
  for (const s of [-1, 1]) k.ball(.15, '#2b2347', s * .38, 4.42, .94, { sides: 8, sy: 1.4, shade: 0 }).box(.42, .12, .14, '#5a3216', s * .38, 4.66, .98, { rz: s * .22, shade: 0 });
  k.box(.5, .1, .1, '#a3402c', 0, 4.02, .98, { shade: 0 }).add(new THREE.TorusGeometry(.98, .3, 8, 16, Math.PI), '#f0473d', 0, 4.95, -.05, { ry: Math.PI / 2, skin: 'cloth' });
  // Sword raised in one hand, shield in the other.
  k.beam([1.45, 2.7, .65], [2.15, 6, .9], .38, '#eef3ff', { deep: .12, skin: 'metal' }).beam([1.1, 3, .7], [1.95, 2.85, .75], .24, GOLD).ball(.2, '#46e0ff', 1.38, 2.35, .62, { sides: 8 });
  shield(k, -1.6, 2.9, 1, '#2f74ea', 1.05, -.25);
  for (const x of [-1, 1]) for (const z of [-1, 1]) torch(k, x * 2.55, .6, z * 1.7, 1.9);
  return { height: 7, moving: [[-2.55, 1.7], [2.55, 1.7], [-2.55, -1.7], [2.55, -1.7]].map(([x, z]) => flame(x, 2.55, z, .85)) };
}

function photoHouse(k) {
  footing(k, 7, 5.6, .6); stairs(k, 2.7, 1.8, 2);
  k.box(5.6, 3.3, 3.8, PLASTER, 0, .6, -.2).box(5.75, 1.1, 3.95, WOOD_DARK, 0, .6, -.2);
  for (const x of [-2.75, 2.75]) for (const z of [-2, 1.65]) k.box(.55, 3.4, .55, WOOD_DARK, x, .6, z);
  k.gable(6.9, 2.1, 5, '#ff7a1f', 0, 4, -.2);
  // A giant camera on the roof.
  k.put(0, 5.05, 1.1, 0, () => {
    k.box(3.3, 2.1, 1.6, '#39425f', 0, 0, 0, { round: .24, fine: 2 }).box(3.38, .5, 1.68, '#f0473d', 0, .75, 0, { round: .1 }).box(1.3, .55, 1.1, IRON, 0, 2.05, 0, { round: .12 }).box(.8, .3, .16, '#bfeaff', 0, 2.15, .52, { shade: 0 });
    k.cyl(.26, .26, .3, '#f0473d', -1.15, 2.08, 0, { skin: 'metal' }).box(.7, .5, .5, GOLD, 1.15, 2.05, .1);
    k.cyl(1.08, 1.16, .75, IRON, 0, 1.02, .7, { rx: Math.PI / 2 }).ring(1.06, .15, GOLD, 0, 1.02, 1.46).cyl(.88, .88, .16, NAVY, 0, 1.02, 1.36, { rx: Math.PI / 2 }).ball(.66, '#46b4ff', 0, 1.02, 1.42, { sz: .45, skin: 'metal' }).ball(.17, '#ffffff', -.25, 1.28, 1.7, { shade: 0, sides: 8 });
  });
  door(k, 0, .6, 1.8, { w: 1.35, h: 1.95 });
  // Framed photographs along the front.
  const photo = (x, y, z, sky, hill, ry = 0) => k.put(x, y, z, ry, () => { k.box(1.35, 1.2, .16, GOLD, 0, 0, 0).box(1.08, .94, .22, sky, 0, .13, 0, { shade: 0 }).slab([[-.5, 0], [.5, 0], [.15, .5], [-.05, .3], [-.2, .42]], .1, hill, 0, .16, .12, { shade: 0 }).ball(.1, '#fff3b0', .3, .84, .12, { sides: 8, shade: 0 }); });
  photo(-1.9, 2, 1.82, '#6fd0ff', '#4e9a3b'); photo(1.9, 2, 1.82, '#ff9f6b', '#7a3f8c');
  k.beam([3.6, 0, 2.6], [3.9, 2.6, 2.1], .13, WOOD_DARK).beam([4.4, 0, 2.4], [4, 2.6, 2.1], .13, WOOD_DARK).beam([4, 0, 1.4], [3.95, 2.5, 2.1], .13, WOOD_DARK); photo(3.95, 1.1, 2.35, '#7fe0c8', '#2f74ea', .15);
  barrel(k, -3.9, 0, 1.4, .8);
  const flash = new Kit().slab(star(8, 1.15, .38), .1, '#fffbe0', 0, 0, 0, { shade: 0 });
  return { height: 8.2, moving: [[flash, (mesh, t) => { mesh.position.set(1.15, 7.4, 1.6); mesh.scale.setScalar(Math.max(.001, 1 - Math.abs((t % 4) - .25) * 4)); }]] };
}

function market(k) {
  k.box(7.2, .45, 5.8, WOOD, 0, 0, 0).box(7.4, .24, 6, WOOD_DARK, 0, 0, 0);
  k.box(5.9, 1.3, 1.4, WOOD, 0, .4, 1.4).box(6.3, .24, 1.8, WOOD_DARK, 0, 1.65, 1.4);
  for (let i = 0; i < 4; i++) k.box(1.2, .9, .12, i % 2 ? '#12b981' : CREAM, -2.1 + i * 1.4, .6, 2.12, { skin: 'plank' });
  for (const x of [-2.9, 2.9]) for (const z of [-1.9, 2]) k.box(.36, z > 0 ? 3.6 : 4.8, .36, WOOD_DARK, x, .4, z);
  k.box(5.9, 3.4, .3, WOOD, 0, .4, -1.95); for (const y of [1.9, 3]) k.box(5.6, .16, .7, WOOD_DARK, 0, y, -1.6);
  // Striped awning with a scalloped edge.
  const n = 9;
  for (let i = 0; i < n; i++) {
    const color = i % 2 ? CREAM : '#12b981', x = -3.36 + i * .84;
    k.beam([x, 5.35, -2.4], [x, 4.15, 2.75], .84, color, { deep: .2, skin: 'cloth', shade: .08 }).cyl(.42, .42, .2, color, x, 4.12, 2.72, { rx: Math.PI / 2, sides: 14, shade: 0, skin: 'cloth' });
  }
  k.beam([-3.9, 5.5, -2.4], [3.9, 5.5, -2.4], .3, GOLD);
  const shirt = [[-.8, .6], [-.32, .85], [0, .66], [.32, .85], [.8, .6], [.6, .14], [.42, .26], [.42, -.8], [-.42, -.8], [-.42, .26], [-.6, .14]];
  k.slab(shirt, .16, '#f0473d', -1.9, 3.2, -1.2, { skin: 'cloth' }).slab(shirt, .16, '#2f74ea', 0, 3.2, -1.2, { skin: 'cloth' }).slab(shirt, .16, '#ffc62b', 1.9, 3.2, -1.2, { skin: 'cloth' });
  for (const x of [-1.9, 0, 1.9]) k.slab(star(5, .24, .11), .24, CREAM, x, 3.15, -1.2, { shade: 0 });
  for (let i = 0; i < 6; i++) k.cyl(.22, .16, .5, ['#f0473d', '#2f74ea', '#ffc62b'][i % 3], -2.3 + i * .92, 2.06, -1.5, { sides: 12 });
  // Goods on the counter: hats, mugs, parcels and a pot of gold.
  k.box(1, .7, .9, '#f0473d', -2.2, 1.88, 1.3, { skin: 'cloth' }).box(1.04, .16, .94, GOLD, -2.2, 2.15, 1.3).box(.16, .74, .94, GOLD, -2.2, 1.87, 1.3).turned([[.7, 0], [.62, .08], [.4, .12], [.36, .48], [0, .56]], '#2f74ea', -.8, 1.88, 1.4, { skin: 'cloth' });
  k.cyl(.3, .3, .62, '#fffaf0', .5, 1.88, 1.5).ring(.2, .07, '#fffaf0', .84, 2.2, 1.5).ball(.5, '#a9652c', 1.9, 2.25, 1.35, { sy: .8, skin: 'cloth' }); for (let i = 0; i < 6; i++) k.cyl(.17, .17, .07, GOLD, 1.7 + (i % 3) * .2, 2.58 + (i > 2) * .06, 1.25 + (i % 2) * .2, { sides: 10 });
  barrel(k, 4.1, 0, 2.1, .95); for (let i = 0; i < 7; i++) k.ball(.27, i % 3 ? '#ff5242' : '#9ade3a', 4.1 + Math.sin(i * 1.1) * .27, 1.12 + (i === 6) * .2, 2.1 + Math.cos(i * 1.1) * .27, { sides: 8 });
  crate(k, -4.1, 0, 1.9, 1, .25); crate(k, -4.2, 0, .6, .8, -.1);
  return { height: 6.4, moving: [flag('#ffc62b', -3.4, 5.6, -2.4, .9), flag('#ffc62b', 3.4, 5.6, -2.4, .9)] };
}

function kitchen(k) {
  k.cyl(4, 4.2, .4, STONE_DARK, 0, 0, 0, { sides: 12 }).cyl(3.6, 3.7, .3, STONE, 0, .3, 0, { sides: 12 });
  spokes(8, a => k.beam([Math.sin(a) * 1.9, .7, Math.cos(a) * 1.9], [Math.sin(a) * .3, 1.35, Math.cos(a) * .3], .42, WOOD_DARK, { skin: 'rock' }));
  // Cauldron on a tripod.
  k.turned([[0, 0], [1.3, .22], [2.2, 1], [2.5, 1.95], [2.25, 2.85], [2.05, 3.05], [2.35, 3.25], [2.4, 3.5], [2.05, 3.5], [1.95, 3.1]], '#4d5674', 0, 1.45, 0, { sides: 26, skin: 'metal', shade: .4 });
  k.cyl(2.02, 2.02, .12, '#ff9a24', 0, 4.62, 0, { sides: 26, shade: 0, skin: 'leaf' }).ring(2.42, .12, GOLD, 0, 4.35, 0, { rx: Math.PI / 2 });
  for (const [x, z, color, r] of [[-.9, .5, '#9ade3a', .36], [.7, .95, '#ff5242', .38], [.3, -.7, '#9ade3a', .34], [-.4, -1.1, '#fff0c4', .4], [1.2, -.1, '#fff0c4', .32]]) k.ball(r, color, x, 4.74, z, { sides: 10 });
  for (const s of [-1, 1]) k.ring(.52, .13, GOLD, s * 2.55, 3.4, 0);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5; k.beam([Math.sin(a) * 2.6, .4, Math.cos(a) * 2.6], [Math.sin(a) * 1.95, 2.4, Math.cos(a) * 1.95], .34, IRON); }
  k.beam([.9, 4.5, -.4], [2.5, 8, -1.1], .24, WOOD).ball(.5, WOOD, 2.6, 8.15, -1.15, { sx: .8, sides: 10 });
  // Prep table, bread and a stack of bowls.
  k.put(-3.3, 0, 2.7, .5, () => { k.box(3, .26, 1.4, WOOD, 0, 1.15, 0); for (const x of [-1.2, 1.2]) for (const z of [-.5, .5]) k.box(.24, 1.2, .24, WOOD_DARK, x, 0, z); k.ball(.42, '#e79a45', -.8, 1.6, 0, { sx: 1.5, sy: .8 }).ball(.36, '#e79a45', -.1, 1.58, .3, { sx: 1.4, sy: .8 }).cyl(.36, .2, .28, '#fffaf0', .8, 1.4, 0).cyl(.36, .2, .28, '#fffaf0', .8, 1.55, 0).cyl(.36, .2, .28, '#fffaf0', .8, 1.7, 0); });
  barrel(k, 3.8, 0, 2.2, .95); k.ball(.6, '#d9b277', 3.2, .5, 3.1, { sy: 1.05, skin: 'cloth' }).cyl(.2, .3, .3, '#d9b277', 3.2, 1, 3.1, { skin: 'cloth' });
  const flames = Array.from({ length: 7 }, (_, i) => flame(Math.sin(i * TAU / 7) * 1.75, .75, Math.cos(i * TAU / 7) * 1.75, 1));
  const bubbles = [0, 1, 2].map(i => [new Kit().ball(.34, '#ffc04d', 0, 0, 0, { shade: 0, sides: 10 }), (mesh, t) => { const age = (t * .8 + i / 3) % 1; mesh.position.set(Math.sin(i * 2.2) * 1, 4.7 + age * .4, Math.cos(i * 2.2) * 1); mesh.scale.setScalar(Math.sin(age * Math.PI) + .001); }]);
  return { height: 7, moving: [...flames, ...bubbles, ...smoke(-.4, 5.1, 0, '#ffffff', 1.2)] };
}

function lookout(k) {
  k.add(new THREE.DodecahedronGeometry(3.3, 1).scale(1.1, .55, 1), '#a9b1c2', 0, .3, 0, { skin: 'rock', shade: .35 }).add(new THREE.DodecahedronGeometry(1.7, 1).scale(1, .8, 1), '#b7bfcf', -2, 1.4, -1.1, { skin: 'rock', shade: .3 });
  k.cyl(2.4, 2.7, .3, '#6fc22f', .3, 1.9, .2, { sides: 14, skin: 'leaf' });
  k.box(.5, 6, .5, WOOD_DARK, -1.2, 1.9, -.6).turned([[.36, 0], [.42, .2], [0, .8]], GOLD, -1.2, 7.9, -.6);
  const arrow = [[-1.5, -.44], [1.05, -.44], [1.7, 0], [1.05, .44], [-1.5, .44]], back = arrow.map(([x, y]) => [-x, y]).reverse();
  const sign = (points, color, x, y, ry) => k.slab(points.map(p => p.map(v => v * 1.12)), .2, WOOD_DARK, x, y, -.34, { ry }).slab(points, .3, color, x, y, -.3, { ry, skin: 'plank' });
  sign(arrow, '#f0473d', -.8, 7.1, .2); sign(back, '#2f74ea', -1.5, 6, -.15); sign(arrow, '#ffb81f', -.8, 4.9, -.1);
  // The unrolled campus map on its table.
  k.put(1.3, 2.1, 1.1, -.15, () => {
    for (const x of [-1.5, 1.5]) k.beam([x, 0, -.6], [x * .8, 1.2, -.1], .24, WOOD_DARK).beam([x, 0, .8], [x * .8, 1, .2], .24, WOOD_DARK);
    k.box(3.9, .16, 2.7, '#ffe3a6', 0, 1.15, 0, { rx: .5, skin: 'cloth' }); for (const [y, z] of [[1.82, -1.24], [.62, 1.24]]) k.cyl(.23, .23, 4.3, '#e3b266', -2.15, y, z, { rz: -Math.PI / 2, sides: 12, skin: 'cloth' }).ball(.28, GOLD, -2.2, y, z, { sides: 8 }).ball(.28, GOLD, 2.2, y, z, { sides: 8 });
    k.box(1.3, .08, .8, '#6fc22f', -.85, 1.52, -.45, { rx: .5, shade: 0 }).box(1.1, .08, .7, '#3fb6f5', .95, 1.36, -.1, { rx: .5, shade: 0 }).box(.75, .1, .2, '#f0473d', .1, 1.02, .7, { rx: .5, ry: .78, shade: 0 }).box(.75, .1, .2, '#f0473d', .1, 1.02, .7, { rx: .5, ry: -.78, shade: 0 });
  });
  k.cyl(.2, .26, .9, GOLD, -2.6, 2.6, 1.1, { rx: 1.1, sides: 12 }).cyl(.3, .3, .5, GOLD, -2.6, 3, 1.9, { rx: 1.1, sides: 12 });
  return { height: 8.8, moving: [] };
}

function keep(k) {
  k.cyl(3.3, 3.5, .6, STONE_DARK, 0, 0, 0).cyl(2.2, 2.7, 6, STONE, 0, .5, 0).cyl(2.9, 2.25, .75, STONE_DARK, 0, 6.3, 0);
  spokes(11, a => k.box(.8, .7, .5, STONE, Math.sin(a) * 2.62, 7.02, Math.cos(a) * 2.62, { ry: a, round: .08 }));
  k.cyl(1.7, 1.8, 1.7, PLASTER, 0, 7, 0).spire(2.6, 3.4, '#d43a72', 0, 8.7, 0);
  spokes(5, a => k.cone(.17, .6, GOLD, Math.sin(a) * .5, 12.2, Math.cos(a) * .5, { sides: 6 })); k.ring(.5, .13, GOLD, 0, 12.2, 0, { rx: Math.PI / 2 });
  door(k, 0, .5, 2.6, { w: 1.4, h: 2.2 }); pane(k, 0, 4.2, 2.36, { w: .7, h: 1, sill: STONE_DARK }); pane(k, 0, 7.35, 1.74, { w: .7, h: .9 });
  shield(k, -1.7, 3.4, 1.85, '#d43a72', .75, -.75); shield(k, 1.7, 3.4, 1.85, '#d43a72', .75, .75);
  torch(k, 1.5, .5, 2.9, 1.6); torch(k, -1.5, .5, 2.9, 1.6);
  return { height: 13, moving: [flame(1.5, 2.1, 2.9, .7), flame(-1.5, 2.1, 2.9, .7)] };
}

export const BUILDERS = {
  home: campusHall, events: arena, workshops: workshop, pronites: stage, qrs: gate, accommodations: camp, sponsors: treasury, team: castle,
  ambassadors: signalTower, account: altar, gallery: photoHouse, merchandise: market, mess: kitchen, map: lookout, admin: keep,
};

/** Returns { group, height, label, tick(seconds) } for one of the draw functions above; `label` is how high its name floats. `paint` is shared by every model. */
export function createBuilding(draw, paint, glow) {
  const kit = new Kit(), group = new THREE.Group();
  const { height, label = height, moving = [] } = draw(kit);
  const body = new THREE.Mesh(kit.geometry(), paint.solid);
  body.castShadow = body.receiveShadow = true;
  group.add(body);
  const parts = moving.map(([part, update, lit]) => {
    const mesh = new THREE.Mesh(part.geometry(), typeof lit === 'string' ? paint[lit] : lit ? glow : paint.solid);
    group.add(mesh);
    update(mesh, 0);
    return [mesh, update];
  });
  return { group, height, label, tick(t) { for (const [mesh, update] of parts) update(mesh, t); } };
}
export const createGlow = () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .26, depthWrite: false });
