import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, WOOD_DARK } from './kit';
import { LAND, edge } from './ground';
import { LAMP } from './lamp';
import { TAU, seeded } from './random';
import { boulders, stream } from './river';
import { woods } from './terrain';

const tone = new THREE.Color(), top = new THREE.Color(), low = new THREE.Color();
/** Recolours a finished shape from `dark` underneath to `light` on top, so foliage looks lit by the sky. */
function shadeBy(geometry, dark, light, from, to) {
  const at = geometry.attributes.position, normal = geometry.attributes.normal, color = geometry.attributes.color;
  low.set(dark); top.set(light);
  for (let i = 0; i < at.count; i++) {
    const high = THREE.MathUtils.clamp((at.getY(i) - from) / (to - from) * .62 + (normal.getY(i) * .5 + .5) * .42, 0, 1);
    tone.lerpColors(low, top, high);
    color.setXYZ(i, tone.r, tone.g, tone.b);
  }
  return geometry;
}
/** A lumpy ball of leaves. */
function clump(r, random, { squash = .85, detail = 1 } = {}) {
  const shape = new THREE.IcosahedronGeometry(r, detail), at = shape.attributes.position, p = new THREE.Vector3(), a = random() * 9;
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i);
    const bump = 1 + Math.sin(p.x / r * 3.1 + a) * Math.cos(p.z / r * 3.4 + a) * .11 + Math.sin(p.y / r * 4 + a) * .07;
    at.setXYZ(i, p.x * bump, p.y * bump * squash, p.z * bump);
  }
  return shape;
}
const foliage = (k, shape, x, y, z) => k.add(shape, '#ffffff', x, y, z, { skin: 'leaf', wrap: true, shade: 0 });

function broadleaf(random, dark, light) {
  const crown = new Kit(), trunk = new Kit();
  for (const [x, y, z, r] of [[0, 3, 0, 1.5], [1.1, 2.4, .35, 1.02], [-1.05, 2.35, .4, 1.08], [.15, 2.2, 1.05, .98], [.1, 2.4, -1, 1]]) foliage(crown, clump(r, random, { detail: r > 1.2 ? 2 : 1 }), x, y, z);
  trunk.turned([[.42, 0], [.27, .5], [.22, 1.4], [.3, 2.2]], WOOD_DARK, 0, 0, 0, { sides: 6, skin: 'rock' });
  return mergeGeometries([shadeBy(crown.geometry(), dark, light, 1.2, 4.4), trunk.geometry()]);
}
function pine() {
  const crown = new Kit(), trunk = new Kit();
  [[1.75, .9, 1.7], [1.42, 1.9, 1.6], [1.06, 2.85, 1.45], [.66, 3.7, 1.35]].forEach(([r, y, h], i) => crown.turned([[r * .55, .12], [r, -.16], [r * .93, .08], [r * .5, h * .5], [.03, h]], '#ffffff', 0, y, 0, { sides: 10, skin: 'leaf', shade: 0, ry: i * .7 }));
  trunk.cyl(.2, .32, 1.2, WOOD_DARK, 0, 0, 0, { sides: 7, skin: 'rock' });
  return mergeGeometries([shadeBy(crown.geometry(), '#12633f', '#5fc24d', .6, 4.8), trunk.geometry()]);
}
/** A deodar for the hills: flat, spreading tiers, light enough to draw by the hundred. A `plain` one has a third of the triangles. */
function deodar(plain) {
  const crown = new Kit(), trunk = new Kit();
  [[1.55, .7, 1.9], [1.2, 1.9, 1.8], [.78, 3.1, 1.9]].forEach(([r, y, h], i) => crown.turned(plain ? [[r * .4, .16], [r, -.12], [.02, h]] : [[r * .4, .16], [r, -.12], [r * .56, h * .42], [.02, h]], '#ffffff', 0, y, 0, { sides: plain ? 6 : 7, skin: 'leaf', shade: 0, ry: i * .5 }));
  trunk.cyl(.16, .26, 1, WOOD_DARK, 0, 0, 0, { sides: plain ? 3 : 5, skin: 'rock' });
  return mergeGeometries([shadeBy(crown.geometry(), '#0f4f45', '#58ab5c', .4, 5), trunk.geometry()]);
}
function palm(lean, random) {
  const trunk = new Kit(), leaves = [], tip = new THREE.Vector3();
  tip.set(lean, 4.3, 0);
  const stem = new THREE.CylinderGeometry(.16, .25, 4.3, 7, 7, true).translate(0, 2.15, 0), at = stem.attributes.position;
  for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) + lean * (at.getY(i) / 4.3) ** 2);
  trunk.add(stem, p => Math.floor(p.y / .62) % 2 ? '#b98a54' : '#9c6f3b', 0, 0, 0, { shade: .3, skin: 'rock', wrap: true });
  for (let i = 0; i < 9; i++) {
    const turn = i * TAU / 9 + random() * .3, long = 2.5 + random() * .5, rise = .55 + random() * .4, at = [], n = 6;
    // Each frond is a folded strip that arches up, then droops.
    const spine = t => [t * long, rise * Math.sin(t * 2.2) - t * t * 1.55];
    for (let s = 0; s < n; s++) {
      const [a, b] = [s / n, (s + 1) / n], w = t => .47 * Math.sin(Math.min(1, t * 1.5 + .16) * Math.PI * .5) * (1 - t ** 3.2) + .02;
      const [xa, ya] = spine(a), [xb, yb] = spine(b);
      for (const side of [-1, 1]) {
        const pa = [xa, ya, 0], pb = [xb, yb, 0], qa = [xa + .1, ya - w(a) * .5, side * w(a)], qb = [xb + .1, yb - w(b) * .5, side * w(b)];
        at.push(...(side > 0 ? [...pa, ...qa, ...pb, ...pb, ...qa, ...qb] : [...pa, ...pb, ...qa, ...pb, ...qb, ...qa]));
      }
    }
    const leaf = new THREE.BufferGeometry();
    leaf.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); leaf.computeVertexNormals();
    leaves.push(new Kit().add(leaf, '#ffffff', tip.x, tip.y, tip.z, { ry: turn, skin: 'leaf', shade: 0, scale: .6 }).geometry());
  }
  const nuts = new Kit(); for (let i = 0; i < 3; i++) nuts.ball(.21, '#8a5a2c', tip.x + Math.sin(i * 2.1) * .24, tip.y - .22, Math.cos(i * 2.1) * .24, { sides: 6 });
  return mergeGeometries([shadeBy(mergeGeometries(leaves), '#1f7d3c', '#a3da50', tip.y - 1.5, tip.y + .8), trunk.geometry(), nuts.geometry()]);
}
function bush(random, dark, light, bloom) {
  const k = new Kit(), extras = new Kit();
  for (const [x, z, r] of [[0, 0, .8], [.7, .15, .58], [-.65, .2, .6], [.1, .55, .55]]) foliage(k, clump(r, random, { squash: .8 }), x, r * .55, z);
  if (bloom) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .3 + (i % 3) * .26; extras.gem(.14, bloom, Math.cos(a) * r, .98 - r * .42, Math.sin(a) * r + .22, { shade: 0, skin: 'plain' }); }
  const leaves = shadeBy(k.geometry(), dark, light, 0, 1.2);
  return bloom ? mergeGeometries([leaves, extras.geometry()]) : leaves;
}
/** Broad jungle leaves growing from one point. */
function fern(random) {
  const parts = [];
  for (let i = 0; i < 8; i++) {
    const leaf = new THREE.BufferGeometry(), long = 1 + random() * .4, at = [];
    const row = t => [t * long, Math.sin(t * 2.4) * .85, .27 * Math.sin(t * Math.PI) + .01];
    for (let s = 0; s < 4; s++) { const [xa, ya, wa] = row(s / 4), [xb, yb, wb] = row((s + 1) / 4); at.push(xa, ya, wa, xb, yb, wb, xa, ya, -wa, xb, yb, wb, xb, yb, -wb, xa, ya, -wa); }
    leaf.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); leaf.computeVertexNormals();
    parts.push(new Kit().add(leaf, '#ffffff', 0, 0, 0, { ry: i * TAU / 8 + random() * .4, skin: 'leaf', shade: 0, scale: .5 }).geometry());
  }
  return shadeBy(mergeGeometries(parts), '#1c7a35', '#8fdc46', 0, .9);
}
const boulder = (random, color) => new Kit().add(new THREE.DodecahedronGeometry(1, 1).scale(1.15, .8, 1), color, 0, .25, 0, { skin: 'rock', shade: .4, ry: random() * 3 }).add(new THREE.DodecahedronGeometry(.55, 1).scale(1, .8, 1), color, .95, .1, .45, { skin: 'rock', shade: .4 }).geometry();

/** A single rounded stone, for the hundreds along the river. */
const pebble = (color, cuts) => new Kit().add(new THREE.DodecahedronGeometry(1, cuts).scale(1.2, .8, 1.05), color, 0, .25, 0, { skin: 'rock', shade: .4 }).geometry();

/** Jungle, palms, bushes and rocks. Each kind is one instanced draw. `amount` thins them for small screens. */
export function plant(scene, places, paint, amount) {
  const random = seeded(8), kinds = {
    broad: broadleaf(random, '#17602c', '#83c93f'), lush: broadleaf(random, '#0f553a', '#4fae4c'), blossom: broadleaf(random, '#a3163f', '#ff7c9c'),
    pine: pine(), deodar: deodar(amount < 1), palm: palm(1.5, random), palmTall: palm(-.7, random),
    bush: bush(random, '#1c702e', '#8fd046'), flowers: bush(random, '#1c7a2e', '#8edb3c', '#ff6fa8'), sunny: bush(random, '#23803a', '#a4e84a', '#ffd23e'),
    fern: fern(random), rock: boulder(random, '#b4bccb'), sandRock: boulder(random, '#d8bf95'), riverRock: pebble('#c9ccd3', amount < 1 ? 0 : 1),
  };
  const spots = Object.fromEntries(Object.keys(kinds).map(kind => [kind, []]));
  const grow = (kind, x, z, size, y = 0) => spots[kind].push([x, y, z, size, random() * TAU]);
  const free = (x, z, room) => places.every(({ at }) => Math.hypot(x - at[0], z - at[1]) > room && !(Math.abs(x - at[0]) < 3.4 && z > at[1] && z < at[1] + 7.4)) && stream(x, z).away > 2.7 && Math.hypot(x - LAMP[0], z - LAMP[1]) > 3.6 && Math.hypot(x, (z - 4.6) * 1.4) > 7 && !(Math.abs(x) < 4 && z > 4);
  // Dense jungle round the rim, low in front so it never hides a building.
  for (let i = 0; i < 520 * amount; i++) {
    const angle = random() * TAU, [x, z] = edge(angle, -.5 - random() ** 1.5 * 4.4), front = z > 9;
    if (!free(x, z, front ? 6.4 : 5.9)) continue;
    const roll = random(), back = z < -8;
    if (front) grow(roll < .4 ? 'bush' : roll < .6 ? 'fern' : roll < .75 ? 'flowers' : roll < .85 ? 'sunny' : roll < .93 ? 'rock' : 'palm', x, z, .62 + random() * .4);
    // Deodars and rhododendrons towards the hills, broad trees and palms towards the sea.
    else grow(back ? roll < .56 ? 'pine' : roll < .72 ? 'lush' : roll < .86 ? 'blossom' : 'fern' : roll < .2 ? 'pine' : roll < .5 ? 'broad' : roll < .72 ? 'lush' : roll < .82 ? 'blossom' : roll < .93 && z > 0 ? 'palmTall' : 'fern', x, z, .78 + random() * .55);
  }
  // Scattered greenery between the plots.
  for (let i = 0; i < 420 * amount; i++) {
    const x = (random() - .5) * LAND.x * 1.86, z = (random() - .5) * LAND.z * 1.82;
    if (!free(x, z, 6.5) || Math.hypot(x / LAND.x, z / LAND.z) > 1) continue;
    const roll = random();
    grow(roll < .34 ? 'bush' : roll < .52 ? 'fern' : roll < .68 ? 'flowers' : roll < .8 ? 'sunny' : roll < .9 ? 'rock' : z < 4 ? 'broad' : 'bush', x, z, .5 + random() * .4);
  }
  // Palms and stones along the sand.
  for (let i = 0; i < 88 * amount; i++) {
    const angle = random() * TAU, [x, z] = edge(angle, .9 + random() * 2);
    if ((Math.abs(x) < 12 && z > 0) || z < -7 || stream(x, z).away < 3.6) continue;
    grow(random() < .66 ? (random() < .6 ? 'palm' : 'palmTall') : 'sandRock', x, z, .8 + random() * .4, -.85);
  }
  for (const [x, y, z, size, turn] of woods(amount)) spots.deodar.push([x, y, z, size, turn]);
  for (const [x, y, z, size, turn] of boulders()) spots.riverRock.push([x, y, z, size, turn]);
  const body = new THREE.Object3D(), tint = new THREE.Color();
  for (const [kind, list] of Object.entries(spots)) {
    if (!list.length) { kinds[kind].dispose(); continue; }
    const still = /ock/.test(kind), mesh = new THREE.InstancedMesh(kinds[kind], still ? paint.solid : paint.leafy, list.length);
    list.forEach(([x, y, z, size, turn], i) => {
      body.position.set(x, y, z); body.rotation.set(0, turn, 0); body.scale.setScalar(still ? size * .8 : size); body.updateMatrix();
      mesh.setMatrixAt(i, body.matrix);
      mesh.setColorAt(i, tint.setHSL(.2 + random() * .12, .3, .86 + random() * .12));
    });
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    scene.add(mesh);
  }
  return { palm: kinds.palm, palmTall: kinds.palmTall, rock: kinds.sandRock };
}
