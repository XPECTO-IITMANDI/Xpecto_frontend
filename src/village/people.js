import * as THREE from 'three';
import { SQUARE, lane } from './ground';
import { CREAM, IRON, Kit, STONE_DARK, WOOD_DARK } from './kit';
import { TAU, seeded } from './random';

const SKIN = ['#ffcf9f', '#c98d5e', '#f1b98a'];
/** One villager standing at the origin and facing z. `arms` are 'down', 'up' or 'wide'. `band` is the bright strip on a Himachali cap. */
function person(shirt, skin, { arms = 'down', band } = {}) {
  const k = new Kit();
  k.turned([[.34, 0], [.36, .3], [.24, .66], [0, .7]], shirt, 0, .14, 0, { sides: 10, shade: .1 }).ball(.33, skin, 0, 1.05, 0, { shade: .06, sides: 12 });
  if (band) k.cyl(.35, .36, .26, '#d9dde6', 0, 1.2, 0, { sides: 12, shade: .05 }).cyl(.375, .385, .13, band, 0, 1.2, 0, { sides: 12, shade: 0 });
  else k.turned([[.4, 0], [.37, .1], [.27, .3], [0, .4]], '#f4f7ff', 0, 1.14, 0, { sides: 12 });
  for (const s of [-1, 1]) {
    k.box(.17, .2, .26, '#5a3216', s * .15, 0, .04).ball(.05, '#2b2347', s * .12, 1.06, .31, { sides: 5, shade: 0 });
    const hand = { down: [.38, .55, .08], up: [.5, 1.3, .1], wide: [.76, .78, .05] }[arms];
    if (arms !== 'down') k.beam([s * .22, .68, 0], [s * hand[0], hand[1], hand[2]], .15, shirt, { shade: 0 });
    k.ball(.14, skin, s * hand[0], hand[1], hand[2], { sides: 7 });
  }
  return k.geometry();
}
/** `count` villagers, drawn as one batch per look. */
function crowd(scene, paint, looks, count) {
  const body = new THREE.Object3D(), batches = looks.map(([shirt, options], i) => {
    const mesh = new THREE.InstancedMesh(person(shirt, SKIN[i % 3], options), paint.solid, Math.ceil((count - i) / looks.length));
    mesh.frustumCulled = false; scene.add(mesh);
    return mesh;
  });
  return {
    stand(i, x, y, z, turn, tilt = 0) {
      body.position.set(x, y, z); body.rotation.set(0, turn, tilt); body.updateMatrix();
      batches[i % looks.length].setMatrixAt(Math.floor(i / looks.length), body.matrix);
    },
    done() { for (const mesh of batches) mesh.instanceMatrix.needsUpdate = true; },
  };
}
const SHIRTS = ['#ff6a5e', '#5aa6ff', '#ffd23e', '#7ee05a', '#c58bff'];
const RING = [3.5, 2.3];

/** Villagers stroll along the paths, stopping at each door and at the square. */
function walkers(scene, paint, places, count) {
  const random = seeded(77), all = crowd(scene, paint, SHIRTS.map(shirt => [shirt]), count), doors = places.filter(place => place.id !== 'home');
  const trips = Array.from({ length: count }, (_, i) => {
    const { at } = doors[i % doors.length];
    let from = .1, long = 0;
    // Start clear of the dancers.
    for (let [x, z] = lane(at, from); from < .8 && Math.hypot(x / (RING[0] + 1.3), (z - SQUARE[1]) / (RING[1] + 1.2)) < 1; [x, z] = lane(at, from)) from += .03;
    for (let j = 0; j < 8; j++) { const [ax, az] = lane(at, from + (1 - from) * j / 8), [bx, bz] = lane(at, from + (1 - from) * (j + 1) / 8); long += Math.hypot(bx - ax, bz - az); }
    return { at, from, lap: long * (1.5 + random() * .5) + 5, offset: random(), side: (random() - .5) * 1.1 };
  });
  return t => {
    trips.forEach(({ at, from, lap, offset, side }, i) => {
      const run = (t / lap + offset) % 1, back = run > .5, leg = THREE.MathUtils.clamp((back ? 2 - run * 2 : run * 2) * 1.24 - .12, 0, 1), walking = leg > 0 && leg < 1;
      const along = from + (1 - from) * leg, [x, z] = lane(at, along), [ax, az] = lane(at, along + .01), turn = Math.atan2(ax - x, az - z);
      all.stand(i, x + Math.cos(turn) * side, walking ? Math.abs(Math.sin(t * 7 + i)) * .14 : 0, z - Math.sin(turn) * side, turn + (back ? Math.PI : 0), walking ? Math.sin(t * 7 + i) * .07 : 0);
    });
    all.done();
  };
}

/** A ring of dancers hand in hand round the fire, as in Himachal's Nati. */
function dancers(scene, paint, count) {
  const all = crowd(scene, paint, [['#c2264f', { arms: 'wide', band: '#ffc62b' }], ['#23786b', { arms: 'wide', band: '#ff4f8b' }], ['#e08a1e', { arms: 'wide', band: '#3a7bea' }]], count);
  return t => {
    // Round they go, swaying back a little on every step and closing in on the fire now and then.
    const round = t * .2 + Math.sin(t * 2.6) * .07, near = 1 - .2 * Math.max(0, Math.sin(t * .55)) ** 3;
    for (let i = 0; i < count; i++) {
      const a = i / count * TAU + round, x = Math.sin(a) * RING[0] * near, z = Math.cos(a) * RING[1] * near;
      all.stand(i, x + SQUARE[0], Math.abs(Math.sin(t * 2.6 + (i % 2) * .5)) * .24, z + SQUARE[1], Math.atan2(-x, -z), Math.sin(t * 2.6) * .13);
    }
    all.done();
  };
}

/** Children on the front beach, each with a kite that swoops and tugs on its string. */
function kites(scene, paint) {
  // [x, z, kite colour, trim]
  const flyers = [[-13.5, 21.4, '#f0473d', '#ffc62b'], [8.6, 21.9, '#8a4bf0', '#7ee05a'], [17.5, 19.9, '#2f74ea', '#ff7ab0']], all = crowd(scene, paint, SHIRTS.slice(0, 3).map(shirt => [shirt, { arms: 'up' }]), flyers.length);
  const LINKS = 9, line = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75 });
  const flights = flyers.map(([x, z, color, trim], n) => {
    const k = new Kit();
    // Four panels of cloth on a cross of sticks, then a tail of bows.
    for (const [a, b, tint] of [[[-.85, 0], [0, .85], color], [[0, .85], [.85, 0], trim], [[.85, 0], [0, -1.25], color], [[0, -1.25], [-.85, 0], trim]]) k.slab([[0, 0], b, a], .05, tint, 0, 0, 0, { shade: 0, skin: 'cloth' });
    k.beam([0, -1.25, .05], [0, .85, .05], .07, CREAM, { shade: 0 }).beam([-.85, 0, .05], [.85, 0, .05], .07, CREAM, { shade: 0 });
    const kite = new THREE.Mesh(k.geometry(), paint.solid), tail = Array.from({ length: 5 }, (_, i) => new THREE.Mesh(new Kit().slab([[-.26, .13], [0, 0], [.26, .13], [.26, -.13], [0, 0], [-.26, -.13]], .05, i % 2 ? color : trim, 0, 0, 0, { shade: 0, skin: 'cloth' }).geometry(), paint.solid));
    const string = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(LINKS * 3), 3)), line);
    string.frustumCulled = false; kite.scale.setScalar(1.25);
    scene.add(kite, string, ...tail);
    const where = t => [x + 2.6 + Math.sin(t * .62 + n * 2) * 2.3 + Math.sin(t * 1.7 + n) * .4, 6.2 + Math.sin(t * .9 + n * 2.6) * 1.3 + Math.sin(t * 2.1 + n) * .25, z - 1.6 + Math.cos(t * .5 + n) * .8];
    return t => {
      const [kx, ky, kz] = where(t), [bx] = where(t - .2), lean = THREE.MathUtils.clamp((bx - kx) * .9, -.8, .8);
      kite.position.set(kx, ky, kz); kite.rotation.set(-.45, .15, lean - .15);
      tail.forEach((bow, i) => { const [ax, ay, az] = where(t - .16 * (i + 1)); bow.position.set(ax + Math.sin(t * 5 - i) * .1, ay - 1.75 - i * .42, az + .25 + i * .12); bow.rotation.set(-.4, 0, Math.sin(t * 5 - i) * .5); });
      const spots = string.geometry.attributes.position, hx = x + .5, hy = .55, hz = z + .1;
      for (let i = 0; i < LINKS; i++) { const s = i / (LINKS - 1); spots.setXYZ(i, hx + (kx - hx) * s, hy + (ky - hy) * s - Math.sin(s * Math.PI) * .55, hz + (kz - hz) * s); }
      spots.needsUpdate = true;
      all.stand(n, x + Math.sin(t * .62 + n * 2) * .5, -.8 + Math.max(0, Math.sin(t * 3 + n)) * .1, z, Math.atan2(kx - x, kz - z + 3), Math.sin(t * .62 + n * 2) * .12);
      if (n === flyers.length - 1) all.done();
    };
  });
  return t => { for (const move of flights) move(t); };
}

/** Logs and stones for the fire in the middle of the square; add `flame` on top. */
export function hearthstones(k) {
  k.put(SQUARE[0], 0, SQUARE[1], 0, () => {
    for (let i = 0; i < 9; i++) k.ball(.24, STONE_DARK, Math.sin(i / 9 * TAU) * .95, .08, Math.cos(i / 9 * TAU) * .95, { sides: 7, skin: 'rock' });
    k.cyl(.85, .9, .08, IRON, 0, 0, 0, { sides: 14, skin: 'rock' });
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.beam([Math.sin(a) * .62, .05, Math.cos(a) * .62], [Math.sin(a) * -.06, .95, Math.cos(a) * -.06], .2, WOOD_DARK); }
  });
}

/** Everyone on the island. Returns one function that moves them all. */
export function createPeople(scene, places, paint, detail) {
  const groups = [walkers(scene, paint, places, Math.round(34 * detail)), dancers(scene, paint, 12), kites(scene, paint)];
  return t => { for (const move of groups) move(t); };
}
