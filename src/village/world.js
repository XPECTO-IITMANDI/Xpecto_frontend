import * as THREE from 'three';
import { BUILDERS, createBuilding, createGlow } from './buildings';
import { CREAM, GOLD, IRON, Kit, STONE, STONE_DARK, WOOD, WOOD_DARK } from './kit';
import { createGround, createSea, facing } from './ground';
import { createNight } from './night';
import { plant } from './plants';
import { barrel, crate, flame, shield, torch } from './props';
import { seeded } from './random';
import { createPaint } from './skins';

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

/** Small people strolling between the square and the buildings. */
function villagers(scene, places, paint) {
  const k = new Kit();
  k.turned([[.34, 0], [.36, .3], [.24, .66], [0, .7]], '#ffffff', 0, .14, 0, { sides: 10, shade: .1 }).ball(.33, '#ffcf9f', 0, 1.05, 0, { shade: .06, sides: 12 }).turned([[.4, 0], [.37, .1], [.27, .3], [0, .4]], '#f4f7ff', 0, 1.14, 0, { sides: 12 });
  for (const s of [-1, 1]) k.ball(.14, '#ffcf9f', s * .38, .55, .08, { sides: 7 }).box(.17, .2, .26, '#5a3216', s * .15, 0, .04).ball(.05, '#2b2347', s * .12, 1.06, .31, { sides: 5, shade: 0 });
  const count = 18, mesh = new THREE.InstancedMesh(k.geometry(), paint.solid, count), body = new THREE.Object3D(), random = seeded(77);
  const shirts = ['#ff6a5e', '#5aa6ff', '#ffd23e', '#7ee05a', '#c58bff'];
  const walks = Array.from({ length: count }, (_, i) => {
    mesh.setColorAt(i, new THREE.Color(shirts[i % shirts.length]).lerp(new THREE.Color('#ffffff'), .18));
    const at = places[i % places.length].at, turn = facing(at);
    return { from: [(random() - .5) * 6, 4 + random() * 1.8], to: [at[0] + Math.sin(turn) * 5 + (random() - .5) * 1.6, at[1] + Math.cos(turn) * 5 + (random() - .5)], pace: .026 + random() * .016, offset: random() };
  });
  mesh.frustumCulled = false;
  scene.add(mesh);
  return t => {
    walks.forEach(({ from, to, pace, offset }, i) => {
      const lap = (t * pace + offset) % 1, back = lap > .5, step = back ? 2 - lap * 2 : lap * 2;
      const dx = to[0] - from[0], dz = to[1] - from[1];
      body.position.set(from[0] + dx * step, Math.abs(Math.sin(t * 7 + i)) * .14, from[1] + dz * step);
      body.rotation.set(0, Math.atan2(dx, dz) + (back ? Math.PI : 0), Math.sin(t * 7 + i) * .07);
      body.updateMatrix();
      mesh.setMatrixAt(i, body.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}

/** Clouds drift past low over the open sea, and gulls circle the shore. */
function sky(scene) {
  const material = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#bcd8f5', emissiveIntensity: .42, transparent: true, opacity: .94 });
  const drifting = [[-52, 9, -20, 2.5], [54, 9, -16, 2.7], [-50, 8, 17, 2.4], [50, 8, 21, 2.3], [-20, 10, -46, 2.8], [26, 10, -48, 2.6]].map(([x, y, z, size], i) => {
    const k = new Kit();
    for (const [px, py, pz, r] of [[0, 0, 0, 1.35], [1.5, -.2, .2, 1.05], [-1.5, -.25, .1, 1], [2.6, -.45, 0, .65], [-2.6, -.45, .2, .65], [.7, .6, -.2, .95], [-.6, .5, .1, .8], [.4, -.3, .9, .9]]) k.ball(r, '#ffffff', px, py, pz, { sides: 11 });
    const mesh = new THREE.Mesh(k.geometry(), material);
    mesh.scale.set(size, size * .72, size); mesh.position.set(x, y, z);
    scene.add(mesh);
    return { mesh, x, sway: 2 + i * .3 };
  });
  const wing = new Kit();
  for (const s of [-1, 1]) wing.beam([0, 0, 0], [s * .55, .22, -.06], .2, '#ffffff', { deep: .06, shade: 0 }).beam([s * .55, .22, -.06], [s * 1.15, .05, -.2], .15, '#d6deea', { deep: .06, shade: 0 });
  wing.ball(.17, '#ffffff', 0, 0, .05, { sz: 2, shade: 0, sides: 8 });
  const flock = new THREE.InstancedMesh(wing.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }), 7), body = new THREE.Object3D();
  flock.frustumCulled = false; scene.add(flock);
  const day = new THREE.Color('#bcd8f5'), night = new THREE.Color('#33479c');
  const light = dark => { material.emissive.lerpColors(day, night, dark); flock.visible = dark < .5; };
  const tick = t => {
    for (const { mesh, x, sway } of drifting) mesh.position.x = x + Math.sin(t * .07 + x) * sway;
    for (let i = 0; i < 7; i++) {
      const a = t * (.16 + i * .012) + i * 2.3, r = 9 + i * 1.5;
      body.position.set((i % 2 ? 24 : -27) + Math.cos(a) * r, 9 + Math.sin(t + i) * .7, 12 + Math.sin(a) * r * .7);
      body.rotation.set(0, -a, Math.sin(a) * .2); body.scale.set(.8, .8 * (1 + Math.sin(t * 6 + i * 2) * .9), .8);
      body.updateMatrix(); flock.setMatrixAt(i, body.matrix);
    }
    flock.instanceMatrix.needsUpdate = true;
  };
  return { light, tick };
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

/** `detail` is 1 on large screens; smaller values use a coarser ground and fewer plants. */
export function createWorld(scene, places, detail = 1) {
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

  const { sea, tick: roll } = createSea(paint.dark);
  scene.add(createGround(places, detail < 1 ? 22 : 36, paint.dark), sea);
  const fixed = new Kit();
  mountains(fixed); pier(fixed);
  const ends = walls(fixed);
  for (const [x, z] of ends) torch(fixed, x + Math.sign(x) * 1.2, 0, z, 2);
  const still = new THREE.Mesh(fixed.geometry(), paint.solid);
  still.castShadow = still.receiveShadow = true;
  scene.add(still);
  islets(scene, paint, plant(scene, places, paint, detail));

  const boat = new THREE.Mesh(ship(), paint.solid); boat.castShadow = true; boat.scale.setScalar(.86); boat.position.set(6.8, -1.25, 28.6); scene.add(boat);
  const far = new THREE.Mesh(boat.geometry, paint.solid); far.scale.setScalar(.72); far.position.set(-39, -1.25, 1); scene.add(far);
  const weather = sky(scene);
  const ambient = [villagers(scene, places, paint), weather.tick, t => {
    boat.position.y = -1.3 + Math.sin(t * 1.1) * .12; boat.rotation.set(Math.sin(t * .9) * .035, -1.12, Math.sin(t * 1.1 + 1) * .03);
    far.position.set(-41 + Math.sin(t * .05) * 1.6, -1.35 + Math.sin(t + 2) * .1, 2 + Math.cos(t * .05) * 5); far.rotation.set(Math.sin(t * .8) * .04, -1.2, 0);
  }];
  for (const [x, z] of ends) { const [k, move] = flame(x + Math.sign(x) * 1.2, 2.1, z, .85), mesh = new THREE.Mesh(k.geometry(), paint.fire); scene.add(mesh); ambient.push(t => move(mesh, t)); }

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
  const night = createNight(scene, flames, paint.dark), smoke = new THREE.Color('#c9d6e8'), dusk = new THREE.Color('#3b4a86');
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
    light, celebrate: night.celebrate, buildings, size: id => SIZE[id] ?? 1,
    tick(t) {
      roll(t); paint.wind.value = t;
      for (const move of ambient) move(t);
      night.tick(t);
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
