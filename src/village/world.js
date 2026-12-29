import * as THREE from 'three';
import { MIST, createAir } from './air';
import { createBeacons } from './beacons';
import { createClouds } from './clouds';
import { createCrowd } from './crowd';
import { createFires } from './fire';
import { createForest } from './forest';
import { createLamp } from './lamp';
import { createLand } from './land';
import { createNight } from './night';
import { createPokes } from './pokes';
import { createShips } from './ship';
import { createSky } from './sky';
import { createSparks } from './sparks';
import { createStill } from './still';
import { createWeather } from './weather';

/** How each building is turned: towards the middle of the village. */
const facing = ([x]) => x === 0 ? 0 : x < 0 ? .52 : -.52;

/** The parts of the island that work: robots that spar, an arm that picks and places, a drone. */
function machines(part) {
  const [red, blue, base, upper, fore, drone] = ['events-bot-b', 'events-bot-a', 'workshops-arm-base', 'workshops-arm-upper', 'workshops-arm-fore', 'workshops-drone'].map(part), home = [red, blue].map(bot => bot.position.clone()), pad = drone.position.clone();
  // The arm's three parts hang on each other, though Blender made them side by side.
  for (const [child, parent] of [[upper, base], [fore, upper]]) { const { x, y, z } = child.position; child.position.set(x - (parent === base ? base.position.x : -1.9), y - (parent === base ? base.position.y : .7), z - (parent === base ? base.position.z : 2.3)); }
  base.add(upper); upper.add(fore);
  const steps = [[.9, -.25, .5], [.9, .35, .75], [.9, -.2, .4], [-.9, -.2, .4], [-.9, .4, .8], [-.9, -.2, .5]];
  return t => {
    // They circle each other, dart in, and are thrown back.
    const a = t * .5, dash = Math.max(0, Math.sin(t * 1.7)) ** 6, r = .85 - dash * .5;
    [[blue, 0], [red, Math.PI]].forEach(([bot, half], i) => { const b = a + half + Math.sin(t * .9 + i) * .25; bot.position.set(Math.sin(b) * r, home[i].y, Math.cos(b) * r); bot.rotation.y = b - Math.PI / 2 + Math.sin(t * 2.3 + i * 2) * .2; });
    const at = t / 1.5 % steps.length, i = Math.floor(at), u = Math.min(1, (at - i) * 1.6), s = u * u * (3 - 2 * u), p = steps[i], q = steps[(i + 1) % steps.length], [turn, lean, bend] = p.map((v, k) => v + (q[k] - v) * s);
    base.rotation.y = turn; upper.rotation.z = -lean; fore.rotation.z = -bend * .6 + lean;
    const up = THREE.MathUtils.smoothstep(Math.sin(t * .28), -.5, .1); drone.position.set(pad.x + Math.sin(t * .7) * 1.1 * up, pad.y + up * (1.9 + Math.sin(t * 1.9) * .12), pad.z + Math.cos(t * .5) * .8 * up - .8 * up); drone.rotation.set(Math.cos(t * .7) * .12 * up, t * .4 * up, Math.sin(t * .5) * .1 * up);
  };
}

/**
 * The island of XPECTO. `island` comes from island.js and `level` is what the machine can draw: 2 for everything, 1 for
 * phones. `slice` is from pace.js. `onShell(x, loud)` runs as each firework bursts, and `onHome(left)` as each found spark reaches the great lamp.
 */
export async function createWorld(scene, places, island, level, slice, onShell = () => {}, onHome = () => {}) {
  const air = createAir(), { shapes, kinds, light: baked, pictures } = island;
  air.daySky.value = pictures.daySky; air.nightSky.value = pictures.nightSky;
  const low = { value: 0 }, haze = new THREE.Color(), old = { dark: air.dark, wind: air.time, floats: air.floats };
  const sky = createSky(scene, air), still = await createStill(shapes, kinds, { stuff: pictures.stuff, relief: pictures.relief, prints: pictures.prints, ...baked.still }, air, slice);
  await slice();
  const land = createLand(scene, island.land, kinds, { ...pictures, near: baked.near, far: baked.far }, air, level > 1), near = { box: island.land.grids.near.box, ...baked.near };
  await slice();
  const forest = createForest(scene, island.plants, pictures.sprites, near, air, level > 1 ? 1 : .5);
  await slice();
  const crowd = await createCrowd(scene, island.people, pictures.crowd, near, air, slice, level > 1 ? {} : { share: .5, shadows: 1024 });
  for (const group of still.groups.values()) scene.add(group);
  createFires(scene, shapes.marks, air);
  await slice();
  const clouds = createClouds(scene, old, haze, level > 1 ? 1 : .6), poke = createPokes(scene, old), work = machines(still.part);
  let sail = () => {};
  await slice();

  const size = id => shapes.objects[id].size, buildings = new Map(places.map(({ id }) => [id, { group: still.groups.get(id), height: shapes.objects[id].high, label: Math.max(2.6, shapes.objects[id].high) + .2 }]));
  const flames = shapes.marks.filter(([kind]) => kind !== 'smoke' && kind !== 'steam').map(([kind, x, y, z, size_]) => ({ x, y: y - (kind === 'lamp' ? .5 : .1), z, size: kind === 'lamp' ? .24 : .5 + size_ * .5 }));
  const night = createNight(scene, flames, air.dark, onShell);
  await slice();
  const weather = createWeather(scene, air, level > 1 ? 1 : .6);
  await slice();
  const beacons = createBeacons(scene, places.map(({ id, at: [x, z] }) => ({ id, x, z, height: buildings.get(id).height * size(id) })), air.dark);
  // The story: each building but the keeper's tower has one spark of the great lamp. See sparks.js.
  const lamp = createLamp(scene, air.dark), marks = places.filter(({ id }) => id !== 'admin').map(({ id, at: [x, z] }) => {
    const turn = facing([x, z]), out = 4.9;
    return id === 'home' ? { id, x, y: 5.4, z: z + 3 } : { id, x: x + Math.sin(turn) * out, y: 2.1, z: z + Math.cos(turn) * out };
  });
  const power = count => count ? .16 + .84 * (count / marks.length) ** 1.3 : 0;
  let home = 0, time = 0;
  const sparks = createSparks(scene, marks, lamp.at, air.dark, left => { lamp.set(power(++home)); onHome(left); });
  scene.updateMatrixWorld(true);
  /** Turns day (0) into night (1). The moon stands where the sun did, so the shadows still fit. */
  function light(dark) { air.dark.value = dark; air.mist.value.lerpColors(...MIST, dark); air.mist.value.lerp(new THREE.Color(.5, .3, .3), Math.sin(Math.PI * dark) * .5); haze.copy(air.mist.value); weather.light(dark); }
  light(0);
  return {
    /** Resolves once the clouds' pictures are here. showClouds() skips their slow appearance, for still pictures. */
    ready: clouds.ready, showClouds: clouds.show, light, poke, air,
    /** The sparks in `ids` are already in the lamp. */
    kept(ids) { const all = marks.filter(({ id }) => ids.includes(id)).map(({ id }) => id); sparks.clear(all); home = all.length; lamp.set(power(home), true); },
    /** Sends more sparks to the lamp, and says how many seconds that takes. */
    bring: sparks.send, spark: sparks.at, lamp: lamp.at,
    celebrate: night.celebrate, live: beacons.show, buildings, size,
    salute(x, z) { night.salute(x, z); crowd.cheer(x, z, time); },
    /** Fireworks and confetti over a building. */
    cheer(id) { const { position } = buildings.get(id).group; night.salute(position.x, position.z); beacons.burst(id); crowd.cheer(position.x, position.z, time); },
    /**
     * `near` is 1 when the camera is down among the buildings and sees the horizon, and 0 when it looks on from above.
     * `back` is how much further away than usual it looks on from, so that the haze stays behind the island. `open` is 0
     * while a bank of clouds hides the island from the camera, and 1 once it has parted.
     */
    horizon(near_, back = 0, open = 1) { low.value = near_; air.haze.value.set(84 - near_ * 62 + (1 - near_) * back, 210 - near_ * 40); clouds.look(near_, open); },
    tick(t) { time = t; air.time.value = t; work(t); sail(t); clouds.tick(t); weather.tick(t); lamp.tick(t); sparks.tick(t); night.tick(t); beacons.tick(t); },
    /** Poses the people that `camera` sees and, with `shade`, draws their shadows; to be called before each picture. Shadows may be a picture late. */
    before(renderer, camera, look, t, shade = true) { crowd.tick(t, camera); if (shade) crowd.shade(renderer, look, camera.position.distanceTo(look) * Math.tan(camera.fov * Math.PI / 360) * Math.max(1.35, camera.aspect * 1.05)); },
    dispose() {
      scene.traverse(object => { object.geometry?.dispose(); for (const material of [object.material].flat()) material?.dispose(); if (object.isInstancedMesh) object.dispose(); });
      for (const { day, night: late } of Object.values(baked)) { day.value.dispose(); late.value.dispose(); }
      for (const picture of Object.values(pictures)) picture.dispose();
      crowd.dispose(); forest.facts.dispose();
    },
    /** Uses the texture `made` wherever `old` was. */
    replace(old, made) {
      scene.traverse(({ material }) => { for (const { uniforms = {} } of material ? [material].flat() : []) for (const uniform of Object.values(uniforms)) if (uniform?.value === old) uniform.value = made; });
      old.dispose();
    },
    /** The ships come a little later than the rest. */
    launch(boat) { sail = createShips(scene, boat, pictures.timber, air, land.sea); },
    land, sky, refine: crowd.refine, shadows: crowd.shadows,
  };
}
