import * as THREE from 'three';
import { GOLD, IRON, NAVY, STONE, STONE_DARK, WOOD, WOOD_DARK, star } from './kit';
import { coins, spokes } from './props';
import { TAU } from './random';

// Models for the pictures on event cards, one per category. They are drawn like the buildings
// and only used by tools/art.html, which renders public/village/cards/*.webp.
const WHITE = '#f3f6fd', BLUE = '#2f80ee', RED = '#f0473d', CYAN = '#3fe3ff';
const plinth = (k, trim = GOLD) => k.cyl(3.1, 3.4, .5, STONE_DARK, 0, 0, 0, { sides: 8 }).cyl(2.7, 2.9, .5, STONE, 0, .45, 0, { sides: 8 }).cyl(2.75, 2.75, .16, trim, 0, .9, 0, { sides: 8 });

function robot(k) {
  plinth(k);
  for (const s of [-1, 1]) {
    k.box(1.1, .75, 1.7, '#4a5474', s * .85, 1, .1, { round: .3, skin: 'metal' }).cyl(.34, .4, .8, IRON, s * .8, 1.6, 0);
    k.ball(.52, GOLD, s * 1.6, 3.85, 0, { skin: 'metal' }).beam([s * 1.7, 3.7, .1], [s * 2.25, 2.8, .55], .42, IRON).beam([s * 2.25, 2.8, .55], [s * 1.95, 3.35, 1.5], .46, BLUE, { skin: 'metal' });
    k.ball(.5, RED, s * 1.9, 3.5, 1.75, { skin: 'metal' }).cyl(.3, .3, .3, IRON, s * 1.35, 5.45, 0, { rz: s * Math.PI / 2 }).ball(.27, '#eaffff', s * .42, 5.55, 1.02, { sides: 12, shade: 0 }).ball(.15, NAVY, s * .42, 5.55, 1.22, { sides: 8, shade: 0 });
  }
  k.box(2.7, 2.1, 1.9, BLUE, 0, 2.25, 0, { round: .4, fine: 2, skin: 'metal' }).box(1.4, 1, .3, NAVY, 0, 2.85, .88, { round: .12 }).slab(star(5, .4, .18), .24, GOLD, 0, 3.33, 1.05, { shade: 0 });
  k.cyl(.45, .5, .4, IRON, 0, 4.3, 0).box(2.4, 1.75, 1.9, WHITE, 0, 4.65, 0, { round: .45, fine: 2, skin: 'metal' }).box(1.85, .85, .2, NAVY, 0, 5.12, .92, { round: .2 });
  k.cyl(.07, .07, .75, IRON, 0, 6.35, 0, { sides: 6 }).ball(.27, RED, 0, 7.25, 0, { sides: 12, skin: 'metal' });
  return { height: 7.5 };
}
function coding(k) {
  plinth(k);
  k.box(5, .34, 3.3, '#56607f', 0, 1.05, .9, { round: .14, skin: 'metal' }).box(4.5, .1, 1.7, NAVY, 0, 1.36, .5, { round: .04 });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) k.box(.34, .12, .3, (r * 3 + c) % 7 ? '#dfe6f4' : GOLD, -1.95 + c * .43, 1.42, -.1 + r * .39, { round: .04, shade: 0 });
  k.box(1.3, .08, .7, '#77829f', 0, 1.38, 1.98, { round: .04 });
  k.put(0, 1.3, -.75, 0, () => {
    k.box(5, 3.6, .3, '#56607f', 0, 0, 0, { round: .14, rx: -.22, skin: 'metal' }).box(4.55, 3.1, .3, '#12193d', 0, .22, .07, { round: .06, rx: -.22, shade: .1 });
    const line = (x, y, w, color) => k.box(w, .2, .1, color, x + w / 2, y, .28 - y * .222, { round: .04, rx: -.22, shade: 0 });
    line(-1.9, 2.75, .9, '#ff7ab8'); line(-.85, 2.75, 1.5, CYAN); line(-1.5, 2.35, 1.2, '#ffd94a'); line(-.15, 2.35, 1.6, WHITE); line(-1.5, 1.95, 2.1, '#8dea4a'); line(-1.1, 1.55, .8, '#ff7ab8'); line(-.15, 1.55, 1.3, CYAN); line(-1.5, 1.15, 1.5, WHITE); line(-1.9, .75, .5, '#ffd94a');
  });
  const angle = s => [[0, 0], [.62, .95], [.24, .95], [-.38, 0], [.24, -.95], [.62, -.95]].map(([x, y]) => [x * s, y]);
  k.slab(angle(1), .4, GOLD, -3, 4.2, .6).slab(angle(-1).reverse(), .4, GOLD, 3, 4.2, .6);
  return { height: 5.5 };
}
function mind(k) {
  plinth(k);
  k.turned([[1.7, 0], [1.5, .4], [.9, .7], [1.3, 1.2], [1.75, 1.45]], WOOD_DARK, 0, 1, 0, { sides: 14 }).cyl(1.8, 1.8, .22, GOLD, 0, 2.4, 0);
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .4; k.beam([Math.sin(a) * 1.7, 2.4, Math.cos(a) * 1.7], [Math.sin(a) * 1.95, 3.6, Math.cos(a) * 1.95], .3, GOLD); }
  k.ball(2, '#6a4bf0', 0, 4.3, 0, { sides: 26, skin: 'metal', shade: .35 });
  const nodes = [[0, 5.4, 1.75], [-1.1, 4.8, 1.75], [1.1, 4.9, 1.7], [-.6, 3.8, 2], [.65, 3.75, 2], [0, 4.6, 2.1], [-1.5, 3.9, 1.35], [1.55, 3.9, 1.3], [0, 3.1, 1.75]];
  for (const [a, b] of [[0, 1], [0, 2], [1, 5], [2, 5], [0, 5], [5, 3], [5, 4], [1, 6], [2, 7], [3, 6], [4, 7], [3, 8], [4, 8], [3, 4]]) k.beam(nodes[a], nodes[b], .09, '#bff6ff', { shade: 0, skin: 'plain' });
  nodes.forEach((p, i) => k.ball(i === 5 ? .3 : .21, i % 3 ? CYAN : '#ffe14d', ...p, { sides: 10, shade: 0 }));
  spokes(3, a => k.gem(.32, '#ffe14d', Math.sin(a + .5) * 2.9, 6.1 + Math.sin(a) * .5, Math.cos(a + .5) * 1.3));
  return { height: 6.6 };
}
function electronics(k) {
  plinth(k, '#2fb35a');
  k.box(4.6, .3, 4.6, '#1c9a4a', 0, 1.05, 0, { round: .08 });
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const at = -1.5 + i * .5; k.box(.16, .08, 1, GOLD, at, 1.33, s * 1.75, { round: .02 }).box(1, .08, .16, GOLD, s * 1.75, 1.33, at, { round: .02 }); }
  k.box(2.7, .7, 2.7, '#2c3459', 0, 1.35, 0, { round: .12, skin: 'metal' }).box(1.8, .1, 1.8, '#56607f', 0, 2.03, 0, { round: .04 });
  // A coil throwing sparks.
  k.cyl(.75, .95, .5, IRON, 0, 2.1, 0); for (let i = 0; i < 8; i++) k.ring(.62 - i * .02, .13, i % 2 ? '#ff9b3d' : '#e2782a', 0, 2.75 + i * .25, 0, { rx: Math.PI / 2, skin: 'metal' });
  k.cyl(.35, .4, 2.3, IRON, 0, 2.5, 0).ball(.95, GOLD, 0, 5.4, 0, { sides: 20, skin: 'metal' });
  const bolt = [[0, 0], [.7, 1.1], [.3, 1.05], [.75, 2.2], [-.3, .85], [.12, .9]];
  spokes(4, a => k.slab(bolt.map(p => p.map(v => v * .85)), .16, a < 3 ? '#fff27a' : CYAN, Math.sin(a + .5) * 1.5, 5, Math.cos(a + .5) * 1.5, { ry: a, rz: -Math.sin(a + .5) * .9, shade: 0 }));
  for (const [x, z, color] of [[-1.85, 1.85, RED], [1.85, 1.85, BLUE], [-1.85, -1.85, BLUE]]) k.cyl(.36, .36, .9, color, x, 1.35, z, { skin: 'metal' }).cyl(.3, .3, .06, WHITE, x, 2.24, z);
  return { height: 7.2 };
}
function gaming(k) {
  plinth(k, '#a54bf2');
  k.put(0, 1.7, 0, 0, () => {
    const pad = new THREE.Shape(); pad.moveTo(-2, 1.5); pad.quadraticCurveTo(0, 1.95, 2, 1.5); pad.quadraticCurveTo(3.2, 1.2, 3.3, -.8); pad.quadraticCurveTo(3.25, -2, 2.3, -1.75); pad.quadraticCurveTo(1.7, -1.3, 1.3, -.7); pad.lineTo(-1.3, -.7); pad.quadraticCurveTo(-1.7, -1.3, -2.3, -1.75); pad.quadraticCurveTo(-3.25, -2, -3.3, -.8); pad.quadraticCurveTo(-3.2, 1.2, -2, 1.5);
    const body = new THREE.ExtrudeGeometry(pad, { depth: .8, bevelEnabled: true, bevelSize: .28, bevelThickness: .28, bevelSegments: 4, curveSegments: 16 });
    k.add(body, '#8b3df0', 0, 2.6, -.3, { rx: -.35, skin: 'metal' });
    const face = (x, y, up = .82) => [x, 2.6 + y * Math.cos(.35) + up * Math.sin(.35), -.3 + up * Math.cos(.35) - y * Math.sin(.35)];
    const flat = { rx: Math.PI / 2 - .35 };
    k.cyl(.62, .7, .3, NAVY, ...face(-1.1, -.12), flat).ball(.52, '#39425f', ...face(-1.1, -.12, 1.3), { sy: .6 }).cyl(.62, .7, .3, NAVY, ...face(1.1, -.12), flat).ball(.52, '#39425f', ...face(1.1, -.12, 1.3), { sy: .6 });
    k.box(.36, 1.15, .3, WHITE, ...face(-2.2, .1, 1.05), { rx: -.35 }).box(1.15, .36, .3, WHITE, ...face(-2.2, .48, 1.05), { rx: -.35 });
    [[2.2, 1.12, '#ffe14d'], [2.2, .28, '#6ee04a'], [1.78, .7, '#46b4ff'], [2.62, .7, '#ff5b4d']].forEach(([x, y, color]) => k.cyl(.23, .23, .22, color, ...face(x, y, 1.02), { ...flat, skin: 'metal' }));
    k.slab(star(5, .42, .19), .2, GOLD, ...face(0, .85, 1.1), { rx: -.35, shade: 0 });
  });
  k.cyl(.45, .8, 1.6, IRON, 0, 1, -.4);
  return { height: 6.4 };
}
function drone(k) {
  k.cyl(3.4, 3.7, .5, STONE_DARK, 0, 0, 0, { sides: 8 }).cyl(3.1, 3.2, .35, STONE, 0, .4, 0, { sides: 8 }).ring(2.1, .16, GOLD, 0, .78, 0, { rx: Math.PI / 2 }).box(.4, .06, 1.7, GOLD, -.5, .74, 0).box(.4, .06, 1.7, GOLD, .5, .74, 0).box(1, .06, .4, GOLD, 0, .74, 0);
  k.box(2.1, .95, 2.5, WHITE, 0, 3.3, 0, { round: .38, fine: 2, skin: 'metal' }).box(1.5, .3, 2, RED, 0, 4.1, 0, { round: .14, skin: 'metal' }).ball(.5, NAVY, 0, 3.35, 1.25, { skin: 'metal' }).ball(.24, CYAN, 0, 3.35, 1.66, { sides: 10, shade: 0 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    k.beam([x * .8, 3.8, z * .8], [x * 2.5, 4.1, z * 2.3], .32, '#4a5474', { skin: 'metal' }).cyl(.42, .36, .7, IRON, x * 2.5, 3.8, z * 2.3).ring(1.35, .11, x * z > 0 ? RED : BLUE, x * 2.5, 4.55, z * 2.3, { rx: Math.PI / 2, skin: 'metal' }).cyl(1.25, 1.25, .04, '#d6ecff', x * 2.5, 4.56, z * 2.3, { shade: 0 }).beam([x * 2.5 - 1.1, 4.68, z * 2.3 - .4], [x * 2.5 + 1.1, 4.68, z * 2.3 + .4], .2, WHITE, { deep: .07 }).ball(.17, GOLD, x * 2.5, 4.75, z * 2.3, { sides: 8 });
    k.beam([x * .75, 3.4, z * .5], [x * 1.15, 2.1, z * .8], .16, IRON);
  }
  for (const x of [-1.15, 1.15]) k.beam([x, 2.1, -1.4], [x, 2.1, 1.4], .2, IRON);
  return { height: 5 };
}
function design(k) {
  k.box(8, .5, 3.4, '#37a0e6', 0, 0, 0, { round: .2, skin: 'metal' });
  for (const s of [-1, 1]) {
    k.box(1.7, 1.7, 3.3, STONE, s * 3.4, .1, 0).box(1.9, .3, 3.5, STONE_DARK, s * 3.4, 1.7, 0);
    for (const z of [-1.15, 1.15]) { k.box(.55, 4.6, .55, '#f0473d', s * 1.9, .4, z, { skin: 'metal' }).turned([[.42, 0], [0, .6]], GOLD, s * 1.9, 5, z, { sides: 4 }); k.beam([s * 1.9, 4.8, z], [s * 4.1, 2.1, z], .13, GOLD); }
    k.box(.5, .4, 2.6, '#f0473d', s * 1.9, 4.2, 0, { skin: 'metal' });
  }
  k.box(8.2, .34, 2.5, WOOD, 0, 2, 0);
  for (const z of [-1.15, 1.15]) { let last = null; for (let i = 0; i <= 8; i++) { const x = -1.9 + i * .475, p = [x, 3 + (x / 1.9) ** 2 * 1.7, z]; if (last) k.beam(last, p, .15, GOLD); if (i && i < 8) k.beam(p, [x, 2.2, z], .07, IRON); last = p; } k.beam([-4, 2.8, z], [4, 2.8, z], .12, WOOD_DARK); }
  return { height: 5.6 };
}
function business(k) {
  plinth(k);
  k.box(4.2, 2, 2.7, WOOD, 0, 1, 0, { round: .1 }); for (const x of [-1.9, 0, 1.9]) k.box(.4, 2.08, 2.8, GOLD, x, .98, 0, { round: .06 }); k.box(4.4, .3, 2.9, GOLD, 0, 2.75, 0, { round: .06 });
  k.put(0, 3, -1.35, 0, () => { k.add(new THREE.CylinderGeometry(1.4, 1.4, 4.2, 14, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).translate(0, 0, 0), WOOD_DARK, 0, .3, -.5, { rx: -1.15, skin: 'plank' }); for (const x of [-1.9, 0, 1.9]) k.add(new THREE.TorusGeometry(1.42, .14, 8, 14, Math.PI).rotateY(Math.PI / 2), GOLD, x, .3, -.5, { rx: -1.15 }); });
  k.box(1, 1, .3, GOLD, 0, 1.9, 1.35).cyl(.17, .17, .2, NAVY, 0, 2.5, 1.45, { rx: Math.PI / 2, sides: 10 });
  k.ball(1.85, GOLD, 0, 2.75, 0, { sy: .55, sz: .62 }); for (let i = 0; i < 22; i++) k.cyl(.38, .38, .13, i % 2 ? '#ffd94a' : GOLD, Math.sin(i * 2.4) * 1.5, 3.05 + (i % 5) * .16, Math.cos(i * 1.7) * .8, { rx: Math.sin(i) * .7, rz: Math.cos(i * 2) * .7, sides: 12, skin: 'metal' });
  k.gem(.4, RED, -.8, 3.95, .5).gem(.38, '#38d97e', .7, 4, .5).gem(.4, '#3fa8ff', 0, 4.15, 0);
  coins(k, -2.3, 1, 1.75, 4); coins(k, 2.2, 1, 1.8, 6); coins(k, 1.5, 1, 2.1, 2);
  return { height: 5 };
}
function champion(k) {
  plinth(k);
  k.cyl(1.4, 1.6, .7, WOOD_DARK, 0, 1, 0).box(1.4, .45, .2, GOLD, 0, 1.12, 1.48);
  k.turned([[1.1, 0], [.95, .25], [.4, .6], [.32, 1.3], [.62, 1.6], [1.35, 2.2], [1.85, 3.2], [2, 4.4], [2.12, 4.5], [1.86, 4.55], [1.7, 3.4], [0, 2.6]], GOLD, 0, 1.65, 0, { sides: 26, shade: .3 });
  for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(.95, .2, 8, 18, Math.PI * 1.25).rotateZ(-Math.PI * .62), GOLD, s * 2, 5, 0, { ry: s > 0 ? 0 : Math.PI });
  k.slab(star(5, .95, .43), .3, '#fff3b0', 0, 4.95, 1.86, { shade: 0, rx: .12 });
  for (const s of [-1, 1]) coins(k, s * 2.1, 1.05, .9, 3 + s);
  return { height: 6.9 };
}
function racer(k) {
  k.box(7.4, .4, 4.6, '#4a5268', 0, 0, 0, { round: .2 }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.box(.82, .16, .4, i % 2 ? RED : WHITE, -3.28 + i * .82, .36, s * 2.05, { round: .04 });
  for (let i = 0; i < 5; i++) k.box(.8, .05, .18, WHITE, -3 + i * 1.5, .4, 0, { round: .02, shade: 0 });
  for (const x of [-1.6, 1.7]) for (const z of [-1.25, 1.25]) k.cyl(.85, .85, .6, NAVY, x, .4 + .85 - .3, z, { rx: Math.PI / 2, sides: 18 }).cyl(.42, .42, .66, GOLD, x, .4 + .85 - .33, z, { rx: Math.PI / 2, sides: 10 });
  k.box(4.4, .75, 1.9, RED, 0, .95, 0, { round: .3, fine: 2, skin: 'metal' }).box(2.2, .85, 1.5, WHITE, -.35, 1.6, 0, { round: .35, fine: 2, skin: 'metal' }).box(.2, .45, 1.1, NAVY, .74, 1.85, 0, { round: .08 });
  for (const z of [-.3, .3]) k.ball(.2, CYAN, .85, 2.05, z, { sides: 10, shade: 0 });
  k.box(.2, .9, .2, IRON, -2, 1.6, -.6).box(.2, .9, .2, IRON, -2, 1.6, .6).box(.75, .16, 2.3, BLUE, -2.05, 2.45, 0, { round: .06 }).cyl(.05, .05, 1.1, IRON, -.9, 2.4, .4, { sides: 6 }).ball(.17, RED, -.9, 3.5, .4, { sides: 8 });
  k.cyl(.12, .12, 4.4, WOOD_DARK, 3, .4, -1.7, { sides: 8 }); for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) k.box(.46, .4, .1, (r + c) % 2 ? NAVY : WHITE, 2.7 - c * .46, 3.1 + r * .4, -1.7 + Math.sin(c * 1.2) * .12, { round: 0, shade: 0 });
  return { height: 5 };
}
function chess(k) {
  k.box(6.4, .5, 6.4, WOOD_DARK, 0, 0, 0, { round: .12 }); for (let x = 0; x < 6; x++) for (let z = 0; z < 6; z++) k.box(.98, .14, .98, (x + z) % 2 ? '#6b4a2b' : '#f6e3b8', -2.5 + x, .46, -2.5 + z, { round: .03, shade: .05, skin: 'plain' });
  const pawn = (x, z, color) => k.turned([[.48, 0], [.42, .22], [.2, .5], [.16, .95], [.3, 1.02], [0, 1.1]], color, x, .6, z, { sides: 14, skin: 'metal' }).ball(.32, color, x, 1.9, z, { sides: 12, skin: 'metal' });
  pawn(-2.5, 1.5, WHITE); pawn(2.5, .5, NAVY); pawn(1.5, 2.5, NAVY);
  k.turned([[.95, 0], [.85, .35], [.45, .75], [.36, 2.5], [.62, 2.75], [.5, 2.95], [.78, 3.8], [0, 3.7]], GOLD, -.5, .6, -.5, { sides: 20 }).box(.18, .85, .18, GOLD, -.5, 4.25, -.5).box(.6, .18, .18, GOLD, -.5, 4.65, -.5);
  k.turned([[.85, 0], [.76, .3], [.42, .65], [.4, 1.5], [.75, 1.7], [.75, 2.3], [.5, 2.3], [0, 2.1]], BLUE, 1.5, .6, -1.5, { sides: 16, skin: 'metal' }); spokes(5, a => k.box(.3, .32, .3, BLUE, 1.5 + Math.sin(a) * .58, 2.85, -1.5 + Math.cos(a) * .58, { ry: a, round: .05, skin: 'metal' }));
  return { height: 5.6 };
}
function football(k) {
  k.cyl(3.5, 3.7, .5, '#5fae2b', 0, 0, 0, { sides: 24, skin: 'leaf' }).ring(2.6, .07, WHITE, 0, .52, 0, { rx: Math.PI / 2 });
  for (const s of [-1, 1]) k.cyl(.13, .13, 3.6, WHITE, s * 2.6, .4, -1.4, { sides: 10 }).beam([s * 2.6, 4, -1.4], [s * 2.6, .5, -2.7], .1, '#c9d4e6'); k.beam([-2.7, 4, -1.4], [2.7, 4, -1.4], .24, WHITE);
  for (let i = 1; i < 11; i++) k.beam([-2.6 + i * .47, 4, -1.4], [-2.6 + i * .47, .5, -2.7], .045, '#e8eefb', { shade: 0, skin: 'plain' }); for (let i = 1; i < 7; i++) k.beam([-2.6, 4 - i * .5, -1.4 - i * .185], [2.6, 4 - i * .5, -1.4 - i * .185], .045, '#e8eefb', { shade: 0, skin: 'plain' });
  k.ball(1.35, WHITE, .2, 1.8, .9, { sides: 28, skin: 'plain' });
  const g = (1 + Math.sqrt(5)) / 2, L = Math.hypot(1, g); for (const a of [-1, 1]) for (const b of [-g, g]) for (const v of [[0, a, b], [a, b, 0], [b, 0, a]]) { const n = new THREE.Vector3(...v).divideScalar(L), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), patch = new THREE.CylinderGeometry(.42, .5, .1, 5).applyQuaternion(q).translate(.2 + n.x * 1.32, 1.8 + n.y * 1.32, .9 + n.z * 1.32); k.add(patch, NAVY, 0, 0, 0, { shade: 0 }); }
  return { height: 4.4 };
}
function quiz(k) {
  plinth(k, BLUE);
  k.turned([[.75, 0], [.95, .3], [.95, .5], [.8, .6], [.95, .8], [.95, 1], [.8, 1.1], [.95, 1.3], [.9, 1.55]], IRON, 0, 1, 0, { sides: 18 });
  k.turned([[.9, 0], [1.1, .6], [1.95, 1.7], [2.15, 2.7], [1.85, 3.75], [1.1, 4.4], [0, 4.6]], '#ffe14d', 0, 2.5, 0, { sides: 26, shade: .3, skin: 'metal' });
  k.put(0, 4.3, 2.05, 0, () => { const arc = new THREE.TorusGeometry(.6, .2, 10, 18, Math.PI * 1.35).rotateZ(-Math.PI * .5); k.add(arc, '#1f3fa0', 0, 1, .02, { shade: 0 }).beam([0, .4, .05], [0, -.05, .05], .4, '#1f3fa0', { shade: 0, skin: 'plain' }).ball(.25, '#1f3fa0', 0, -.65, -.08, { shade: 0, sides: 12 }); });
  spokes(8, a => k.beam([Math.sin(a) * 2.7, 5 + Math.cos(a) * 2.7, -.6], [Math.sin(a) * 3.3, 5 + Math.cos(a) * 3.3, -.6], .22, '#fff2a8', { shade: 0, skin: 'plain' }));
  return { height: 7.6 };
}
function bug(k) {
  k.cyl(3.4, 3.7, .5, STONE_DARK, 0, 0, 0, { sides: 8 }).box(4.7, .3, 4.7, '#1c9a4a', 0, .45, 0, { round: .08 }); for (let i = 0; i < 6; i++) k.box(.14, .08, 4.3, GOLD, -1.9 + i * .76, .72, 0, { round: .02 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = -1 + i * .95; k.beam([s * .9, 1.7, z], [s * 2, 2.1, z + (i - 1) * .4], .22, NAVY).beam([s * 2, 2.1, z + (i - 1) * .4], [s * 2.5, .75, z + (i - 1) * .75], .2, NAVY); }
  k.ball(1.75, RED, 0, 1.95, -.25, { sy: .74, sz: 1.12, sides: 26, skin: 'metal' }).ball(.98, NAVY, 0, 1.85, 1.75, { sides: 20, skin: 'metal' }).beam([0, 3.3, -.4], [0, 2.7, 1.25], .12, NAVY);
  for (const [x, z] of [[.75, .5], [-.75, .5], [.95, -.8], [-.95, -.8]]) k.ball(.34, NAVY, x, 2.92 - (z < 0 ? .1 : .08), z, { sy: .5, sides: 12 });
  for (const s of [-1, 1]) k.ball(.3, WHITE, s * .42, 2.2, 2.45, { sides: 12, shade: 0 }).ball(.15, NAVY, s * .42, 2.2, 2.7, { sides: 8, shade: 0 }).beam([s * .3, 2.6, 1.8], [s * .8, 3.6, 2.3], .09, NAVY).ball(.18, GOLD, s * .8, 3.7, 2.3, { sides: 8 });
  k.put(1.6, 3.2, 2.2, -.2, () => k.add(new THREE.TorusGeometry(1.05, .17, 10, 26), GOLD, 0, 0, 0).cyl(1, 1, .05, '#bfeaff', 0, -.02, 0, { rx: Math.PI / 2, shade: 0, sides: 24 }).beam([.75, -.75, 0], [1.9, -1.9, 0], .34, WOOD));
  return { height: 4.4 };
}
/** Named after what they stand for; see cardArt.js. */
export const TROPHIES = { racer, chess, football, quiz, debug: bug, robotics: robot, coding, ai: mind, electronics, gaming, aerial: drone, design, business, general: champion };
