import * as THREE from 'three';
import { createBeacons } from './beacons';
import { BUILDERS, createBuilding, createGlow } from './buildings';
import { CREAM, GOLD, IRON, Kit, STONE, STONE_DARK, WOOD, WOOD_DARK } from './kit';
import { SQUARE, createGround, createSea, facing } from './ground';
import { createNight } from './night';
import { createPeople, hearthstones } from './people';
import { plant } from './plants';
import { barrel, crate, flame, shield, torch } from './props';
import { seeded } from './random';
import { createPaint } from './skins';
import { createPokes } from './pokes';
import { createSky } from './sky';
import { createClouds } from './clouds';
import { createWeather } from './weather';

/** Snowy Himalayan peaks standing in the sea behind the village. */
function mountains(k) {
  const random = seeded(23);
  const peak = (x, z, h, r) => {
    const shape = new THREE.ConeGeometry(r, h, 11, 9), at = shape.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const y = at.getY(i) + h / 2, a = Math.atan2(at.getX(i), at.getZ(i)), rough = 1 + (Math.sin(a * 4 + x) * .16 + Math.sin(a * 7 + y * .5) * .11) * (1 - y / h);
      at.setXYZ(i, at.getX(i) * rough + Math.sin(y * .9 + x) * .28, y - Math.abs(Math.sin(a * 3 + y * .4)) * .4, at.getZ(i) * rough);
    }
    const plain = shape.toNonIndexed(); plain.computeVertexNormals();
    const line = h * (.46 + random() * .08);
    k.add(plain, p => p.y > line + Math.sin(p.x * 1.9 + x) * 1.2 ? '#ffffff' : p.y < h * .2 ? '#5fa336' : p.y < h * .28 ? '#7d9a58' : '#8f9cba', x, -1.6, z, { shade: .2, skin: 'rock' });
  };
  for (const [x, z, h, r] of [[-35, -27, 9, 5.4], [-28.5, -31, 13.5, 7.2], [-20.5, -30, 10, 6], [-9, -32, 11, 6.2], [-2, -34, 14.5, 7.4], [5.5, -31.5, 10, 6], [17, -31, 11, 6.4], [24.5, -32.5, 15, 7.8], [32.5, -29, 10, 6]]) peak(x, z, h, r);
}

/** A low wall with torches running either side of the front gate. */
function walls(k) {
  const post = (x, z) => k.box(1.05, 1.75, 1.05, STONE, x, 0, z, { round: .14 }).box(1.25, .3, 1.25, STONE_DARK, x, 1.65, z).turned([[.46, 0], [.4, .3], [0, .62]], GOLD, x, 1.92, z, { sides: 4 });
  const ends = [];
  for (const s of [-1, 1]) {
    const line = [[5.4, 14], [8, 14.4], [10.6, 14.6], [13.2, 14.4], [15.8, 13.9]].map(([x, z]) => [x * s, z]);
    line.forEach(([x, z], i) => { post(x, z); if (i) { const [px, pz] = line[i - 1]; k.put((x + px) / 2, 0, (z + pz) / 2, Math.atan2(pz - z, x - px), () => k.box(2.3, 1.3, .72, STONE, 0, 0, 0).box(2.3, .24, .92, STONE_DARK, 0, 1.24, 0)); } });
    ends.push(line.at(-1));
  }
  return ends;
}

/** A wooden pier running out from the gate, with cargo for the ship. */
function pier(k) {
  k.put(0, 0, 21.6, 0, () => {
    for (let i = 0; i < 10; i++) k.box(3.1, .22, .74, i % 3 ? WOOD : '#a8662f', (i % 2) * .08, -.36, i * .8, { round: .05, ry: (i % 3 - 1) * .02 });
    for (const x of [-1.4, 1.4]) for (let i = 0; i < 3; i++) k.cyl(.24, .28, 2.6, WOOD_DARK, x, -2, .4 + i * 3.2, { sides: 9 }).cyl(.3, .3, .16, IRON, x, .32, .4 + i * 3.2, { sides: 9 });
    crate(k, -.8, -.14, 1.6, 1, .2); crate(k, .2, -.14, 1.2, .75, -.2); barrel(k, .9, -.14, 3.2, .85); barrel(k, .95, -.14, 4.3, .75);
  });
}

function ship() {
  const k = new Kit();
  const hull = new THREE.Shape(); hull.moveTo(-4.4, 0); hull.quadraticCurveTo(-4.2, 1.7, -1.2, 1.75); hull.lineTo(2, 1.65); hull.quadraticCurveTo(4.6, 1.3, 5.6, 0); hull.quadraticCurveTo(4.6, -1.3, 2, -1.65); hull.lineTo(-1.2, -1.75); hull.quadraticCurveTo(-4.2, -1.7, -4.4, 0);
  const deck = new THREE.ExtrudeGeometry(hull, { depth: 1.9, bevelEnabled: true, bevelSize: .16, bevelThickness: .12, bevelSegments: 1, curveSegments: 14 }).rotateX(-Math.PI / 2), at = deck.attributes.position;
  for (let i = 0; i < at.count; i++) { const y = at.getY(i), tuck = .62 + .38 * Math.min(1, Math.max(0, y) / 1.4), lift = Math.max(0, Math.abs(at.getX(i)) - 2) ** 1.6 * .12 * Math.max(0, y); at.setXYZ(i, at.getX(i) * (.86 + .14 * Math.min(1, Math.max(0, y) / 1.4)), y + lift, at.getZ(i) * tuck); }
  deck.computeVertexNormals();
  k.add(deck, p => p.y > 1.25 && p.y < 1.8 ? '#ffc01c' : p.y > 1.8 ? WOOD : '#b0532a', 0, -.6, 0, { skin: 'plank', shade: .34 });
  k.box(2.2, 1.3, 2.5, WOOD, -2.9, 1.3, 0).box(2.5, .24, 2.8, WOOD_DARK, -2.9, 2.55, 0).box(.12, .6, .6, '#ffe680', -4.05, 1.65, 0, { shade: 0 });
  k.cyl(.17, .24, 7.4, WOOD_DARK, .5, 1.2, 0, { sides: 8 }).beam([.5, 7.2, -2.3], [.5, 7.2, 2.3], .2, WOOD_DARK).beam([.5, 3.1, -2.2], [.5, 3.1, 2.2], .18, WOOD_DARK).cyl(.55, .42, .6, WOOD, .5, 7.5, 0, { sides: 10 });
  // A bellied sail with the festival's cross.
  const sail = new THREE.PlaneGeometry(4.3, 4, 34, 32), s = sail.attributes.position; for (let i = 0; i < s.count; i++) s.setZ(i, Math.cos(s.getX(i) / 2.15 * 1.4) * Math.cos(s.getY(i) / 2 * 1.3) * 1.05); sail.computeVertexNormals();
  k.add(sail, q => Math.abs(Math.abs(q.x) - Math.abs(q.y) * .95) < .36 && Math.abs(q.y) < 1.45 ? '#2f74ea' : CREAM, .62, 5.15, 0, { ry: Math.PI / 2, skin: 'cloth', shade: .1 });
  k.beam([5.2, 1.7, 0], [7, 2.7, 0], .17, WOOD_DARK).beam([.5, 8, 0], [6.8, 2.7, 0], .05, CREAM, { skin: 'plain' }).beam([.5, 8, 0], [-3.9, 2.6, 0], .05, CREAM, { skin: 'plain' });
  for (let i = 0; i < 3; i++) for (const z of [-1, 1]) k.cyl(.24, .24, .5, IRON, -1 + i * 1.5, .45, z * 1.35, { rx: Math.PI / 2, sides: 10 });
  shield(k, 3.3, 1, 1.05, '#f0473d', .5, .3);
  return k.geometry();
}

/** Rocks and tiny islets offshore, each with a palm or two. */
function islets(scene, paint, { palm, palmTall, rock }) {
  const sand = new Kit(), at = [[-41, 13, 2.6], [43, 3, 2.9], [-44, -9, 1.9], [31, 29, 2.1], [-25, 30.5, 2.3]];
  for (const [x, z, r] of at) sand.turned([[r * 1.45, 0], [r * 1.1, .42], [r * .72, .78], [0, .86]], '#f5d999', x, -1.62, z, { skin: 'rock', shade: .22 }).turned([[r * .74, .7], [r * .5, .98], [0, 1.06]], '#7cc833', x, -1.62, z, { skin: 'leaf', shade: .1 });
  const mesh = new THREE.Mesh(sand.geometry(), paint.solid); mesh.receiveShadow = true; scene.add(mesh);
  const put = (geometry, material, x, z, size, turn, y = -.7) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); m.scale.setScalar(size); m.rotation.y = turn; m.castShadow = true; scene.add(m); };
  at.forEach(([x, z, r], i) => { put(palm, paint.leafy, x - .5, z, .95, i * 1.7); if (r > 2) put(palmTall, paint.leafy, x + r * .4, z + .4, .75, i); put(rock, paint.solid, x + r * .9, z + r * .5, .7, i, -1.4); });
  for (const [x, z, s] of [[-37, 20, 1.2], [38, 14, 1.1], [24, 27, .9], [-33, 26, .8], [40, -6, 1]]) put(rock, paint.solid, x, z, s, x, -1.5);
}

// [day, night] for the sky's light, the light off the ground, the sun or moon, and the haze.
const LIGHT = [['#d5e9ff', '#7f98ff'], ['#b99a68', '#30336e'], ['#fff0d0', '#a9c0ff'], ['#6cc6ee', '#101f5c']];
const SUNSET = new THREE.Color('#ff8a3c');

// The town hall is the biggest thing in the village, as it should be.
const SIZE = { home: 1.22, events: 1.02, team: .98, workshops: 1.02, map: .95, ambassadors: .92, gallery: 1, qrs: 1.02, accommodations: .98, admin: .88 };

/**
 * `detail` is 1 on large screens; smaller values use a coarser ground and fewer plants. `onShell(x, loud)` runs as each
 * firework bursts.
 */
export function createWorld(scene, places, detail = 1, onShell = () => {}) {
  const paint = createPaint(), glow = createGlow(), extras = [glow, paint.solid, paint.leafy, paint.fire, paint.puff];
  scene.fog = new THREE.Fog('#6cc6ee', 105, 215);
  const air = new THREE.HemisphereLight();
  scene.add(air);
  const sun = new THREE.DirectionalLight();
  sun.position.set(-30, 40, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(detail < 1 ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 36, bottom: -36, near: 5, far: 115 });
  sun.shadow.bias = -.0009; sun.shadow.normalBias = .05; sun.shadow.radius = 2.2;
  scene.add(sun);

  const low = { value: 0 }, sky = createSky(scene, paint, scene.fog.color), clouds = createClouds(scene, paint, scene.fog.color, detail), poke = createPokes(scene, paint);
  scene.add(createGround(places, detail < 1 ? 22 : 36, paint), createSea(paint, scene.fog.color, low));
  const fixed = new Kit();
  mountains(fixed); pier(fixed); hearthstones(fixed);
  const ends = walls(fixed);
  for (const [x, z] of ends) torch(fixed, x + Math.sign(x) * 1.2, 0, z, 2);
  const still = new THREE.Mesh(fixed.geometry(), paint.solid);
  still.castShadow = still.receiveShadow = true;
  scene.add(still);
  islets(scene, paint, plant(scene, places, paint, detail));

  const boat = new THREE.Mesh(ship(), paint.solid); boat.castShadow = true; boat.scale.setScalar(.86); boat.position.set(6.8, -1.25, 28.6); scene.add(boat);
  const far = new THREE.Mesh(boat.geometry, paint.solid); far.scale.setScalar(.72); far.position.set(-39, -1.25, 1); scene.add(far);
  const ambient = [createPeople(scene, places, paint, detail), t => {
    boat.position.y = -1.3 + Math.sin(t * 1.1) * .12; boat.rotation.set(Math.sin(t * .9) * .035, -1.12, Math.sin(t * 1.1 + 1) * .03);
    far.position.set(-41 + Math.sin(t * .05) * 1.6, -1.35 + Math.sin(t + 2) * .1, 2 + Math.cos(t * .05) * 5); far.rotation.set(Math.sin(t * .8) * .04, -1.2, 0);
  }];
  for (const [x, y, z, size] of [...ends.map(([x, z]) => [x + Math.sign(x) * 1.2, 2.1, z, .85]), ...[[0, .1, 1.5], [-.42, -.12, 1.05], [.4, -.2, 1.15], [.1, .45, .8]].map(([dx, dz, size]) => [SQUARE[0] + dx, .3, SQUARE[1] + dz, size])]) {
    const [k, move] = flame(x, y, z, size), mesh = new THREE.Mesh(k.geometry(), paint.fire);
    // Put it in place now: the glow after dark is set out from where the flames stand.
    scene.add(mesh); move(mesh, 0); ambient.push(t => move(mesh, t));
  }

  const buildings = new Map(places.map(place => {
    const building = createBuilding(BUILDERS[place.id], paint, glow);
    building.group.position.set(place.at[0], 0, place.at[1]);
    building.group.rotation.y = facing(place.at);
    building.group.scale.setScalar(SIZE[place.id] ?? 1);
    scene.add(building.group);
    return [place.id, building];
  }));
  scene.updateMatrixWorld(true);
  const flames = [];
  scene.traverse(object => { if (object.material === paint.fire) flames.push(object.getWorldPosition(new THREE.Vector3())); });
  const night = createNight(scene, flames, paint.dark, onShell), weather = createWeather(scene, paint, detail),
    beacons = createBeacons(scene, places.map(({ id, at: [x, z] }) => ({ id, x, z, height: buildings.get(id).height * (SIZE[id] ?? 1) })), paint.dark), smoke = new THREE.Color('#c9d6e8'), dusk = new THREE.Color('#3b4a86');
  const between = LIGHT.map(pair => pair.map(css => new THREE.Color(css)));
  /** Turns day (0) into night (1). The moon stands where the sun did, so the shadows drawn once still fit. */
  function light(dark) {
    paint.dark.value = dark;
    [air.color, air.groundColor, sun.color, scene.fog.color].forEach((color, i) => color.lerpColors(...between[i], dark));
    // Dusk passes through a low orange sun.
    const low = Math.sin(Math.PI * dark);
    sun.color.lerp(SUNSET, low * .75);
    air.intensity = 1.62 - dark * .84; sun.intensity = 2.7 - dark * 1.8;
    glow.opacity = .26 + dark * .3;
    paint.puff.emissive.lerpColors(smoke, dusk, dark);
    weather.light(dark);
  }
  light(0);
  return {
    /** Resolves once the clouds' pictures are here. showClouds() skips their slow appearance, for still pictures. */
    ready: clouds.ready, showClouds: clouds.show,
    light, poke, celebrate: night.celebrate, live: beacons.show, buildings, size: id => SIZE[id] ?? 1,
    /** Fireworks and confetti over a building. */
    cheer(id) { const { position } = buildings.get(id).group; night.salute(position.x, position.z); beacons.burst(id); },
    /**
     * `near` is 1 when the camera is down among the buildings and sees the horizon, and 0 when it looks on from above.
     * `back` is how much further away than usual it looks on from, so that the haze stays behind the island. `open` is 0
     * while a bank of clouds hides the island from the camera, and 1 once it has parted.
     */
    horizon(near, back = 0, open = 1) {
      const above = (1 - near) * back;
      low.value = near; sky.visible = near > 0; scene.fog.near = 105 - near * 62 + above; scene.fog.far = 215 - near * 55 + above;
      clouds.look(near, open);
    },
    tick(t) {
      paint.wind.value = t;
      for (const move of ambient) move(t);
      clouds.tick(t); weather.tick(t);
      night.tick(t);
      beacons.tick(t);
      for (const building of buildings.values()) building.tick(t);
    },
    dispose() {
      scene.traverse(object => {
        object.geometry?.dispose();
        for (const material of [object.material].flat()) { material?.map?.dispose(); material?.dispose(); }
        if (object.isInstancedMesh) object.dispose();
        if (object.isLight) object.shadow?.dispose?.();
      });
      for (const material of extras) material.dispose();
      paint.dispose();
    },
  };
}
