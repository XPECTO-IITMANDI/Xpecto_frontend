import * as THREE from 'three';
import { DEEP, FLIGHT_LENGTH, LANDING, LENS, closeUp, cut, ease, fly, mix, overlook, pose } from './camera';
import { LAWN, SAND, WATER } from './pokes';
import { createFinish } from './post';
import { createWorld } from './world';

const clamp = THREE.MathUtils.clamp;
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
/** Whether this is a phone or another small screen. */
export const small = () => Math.min(screen.width, screen.height) < 700;

/**
 * Draws the village on `canvas` and keeps each HTML label above its building.
 * labels: Map of destination id -> element. moving(): false while animation should hold still.
 * onEnter(id) runs on a tap or click; onLost() when WebGL goes away. `night` is whether it opens after dark.
 * covered(): true while the loading screen hides the village. Once it is gone the camera swoops in, or with `film` it
 * flies in over the sea. onFilm(scene) tells where that flight is: 'wait', 'fly', then 'land'.
 * sound(name, options) plays an effect. `kept` are the places whose spark is in the lamp already; onKept(lit) runs once
 * those given to bring() have reached it, with whether the lamp was lit by them. `island` is what loadIsland() fetched.
 */
export function openVillage(canvas, { island, places, labels, moving, onEnter, onLost, night = false, covered = () => false, film = false, onFilm = () => {}, sound = () => {}, kept = [], onKept = () => {} }) {
  // Large screens get the full picture, finished as on film. Small ones draw straight to the screen.
  const level = small() ? 1 : 2, renderer = new THREE.WebGLRenderer({ canvas, antialias: level < 2, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.CustomToneMapping;
  const scene = new THREE.Scene(), finish = level > 1 ? createFinish(renderer) : null;
  const camera = new THREE.PerspectiveCamera(LENS, 1, 20, 460);
  const world = createWorld(scene, places, island, level, (x, loud) => sound('boom', { gain: loud, pan: x / 34, rate: .85 + Math.abs(Math.sin(x)) * .3 }), left => { sound('spark', { rate: 1.25 - left * .03, gain: .8 }); if (!left) arrived(); });
  world.kept(kept);

  world.ready.then(() => { if (calm || !moving() || covered()) world.showClouds(); wake(); });

  const abort = new AbortController(), listen = { signal: abort.signal };
  const spots = places.map(place => {
    const building = world.buildings.get(place.id);
    const box = new THREE.Box3().setFromObject(building.group);
    return { id: place.id, building, box, height: building.height * world.size(place.id), top: new THREE.Vector3(place.at[0], building.label * world.size(place.id) + .3, place.at[1]), swell: 0 };
  });

  // The great lamp can be visited like a building. `errand` is what bring() was asked for, until the last spark is there.
  const lamp = { id: 'lamp', top: new THREE.Vector3(world.lamp.x, 0, world.lamp.z), height: 9.6 };
  let errand = null;
  function arrived() {
    if (!errand) return;
    const { all, light } = errand, still = calm || !moving(); errand = null;
    world.kept(all);
    settling = true;
    if (light) { const start = time; sound('fanfare', { duck: 4 }); if (!still) world.salute(lamp.top.x, lamp.top.z); take(out => closeUp(lamp, time - start, camera.aspect, true, out), 2.4, 3); }
    onKept(light);
  }

  // The camera looks at `view` from a distance of `fit` / zoom; `wanted` is where it is heading.
  const view = { x: 0, z: 0, zoom: .82 }, wanted = { x: 0, z: 0, zoom: 1 };
  let fit = 50, tilt = .7, width = 1, height = 1, rest = 0, limit = 0, time = 0, before = 0, frame = 0;
  // Counting starts below zero, because the first frames are always slow.
  let thin = 1, frames = -40, spent = 0, crawl = -8, calm = false, was = 0, settled = false;
  // The camera leans towards the mouse, sways a little on its own, and starts low and far off when `swoop` is 1.
  const lean = { x: 0, y: 0 }, leaning = { x: 0, y: 0 };
  let swoop = covered() && !film ? 1 : 0, cheering = null;
  // The opening flight's own clock, in seconds; null when there is none. A `shot` takes the camera to a building, or
  // back up: { from, to(out), age, length, lift, up }.
  let flight = film ? 0 : null, shot = null, landed = film || swoop ? Infinity : -Infinity, named = 0;
  const seen = pose(), goal = pose(), above = pose();
  let drag = null, glide = 0, hovered = null, entering = null, visible = true, ended = false;

  let dark = night ? 1 : 0, darkGoal = dark, wantsNight = night, settling = false;
  function dim(to) { dark = to; world.light(dark); }
  dim(dark);

  const place = new THREE.Vector3(), byMiddle = [...spots].sort((a, b) => Math.hypot(a.top.x, a.top.z) - Math.hypot(b.top.x, b.top.z));
  function resize() {
    width = Math.max(1, canvas.clientWidth); height = Math.max(1, canvas.clientHeight);
    camera.aspect = width / height;
    ({ fit, rest, pitch: tilt } = overlook(camera.aspect));
    limit = Math.max(0, 33 - fit * Math.tan(THREE.MathUtils.degToRad(LENS / 2)) * camera.aspect * .84);
    camera.updateProjectionMatrix();
    fill();
    keepInside();
    // Resizing clears the canvas, so draw before the browser shows it.
    draw(); wake();
  }
  function fill() {
    // Below three quarters of a screen pixel the picture turns to mush, and gains little speed.
    renderer.setPixelRatio(Math.max(.75, Math.min(window.devicePixelRatio || 1, width < 700 ? 1.6 : 1.75) * thin));
    renderer.setSize(width, height, false); finish?.size();
  }
  /** Slow machines draw fewer pixels. Where frames still crawl, the village holds still and is redrawn only when something changes. */
  function pace(gap) {
    crawl = gap > 120 ? crawl + 1 : Math.max(Math.min(crawl, 0), crawl - 1);
    if (crawl > 8 && !calm) { calm = true; thin = 1; world.showClouds(); fill(); }
    if (++frames > 0) spent += gap;
    if (frames < 30) return;
    const each = spent / frames; frames = spent = 0;
    if (calm) return;
    // Aim for forty frames a second. A step that brings nothing is taken back: some browsers never draw more than thirty.
    if (was && !settled && each > was * .92) { thin /= .8; settled = true; fill(); }
    else if (each > (settled ? 45 : 25) && thin > .5) { was = each; thin *= .8; frames = -8; fill(); }
    else was = 0;
  }
  function keepInside() {
    const room = limit + 15 * (1 - 1 / Math.max(1, wanted.zoom));
    if (!entering) { wanted.x = clamp(wanted.x, -room, room); wanted.z = clamp(wanted.z, wanted.zoom > 1.05 ? -10 : 0, wanted.zoom > 1.05 ? 9 : 0); }
  }

  /** The usual view, from high above. */
  function overview(out) {
    const z = view.z + rest, far = swoop ** 3, close = 1 / view.zoom;
    const yaw = (lean.x * .075 + Math.sin(time * .17) * .04) * close - far * .55, pitch = tilt + lean.y * .035 * close - far * .26, distance = fit * close * (1 + far * .35);
    out.eye.set(view.x + Math.sin(yaw) * Math.cos(pitch) * distance, Math.sin(pitch) * distance, z + Math.cos(yaw) * Math.cos(pitch) * distance);
    out.look.set(view.x, 1.5, z); out.fov = LENS;
    return out;
  }
  /** Puts the camera where the flight, the shot or the usual view wants it. */
  function aim() {
    overview(above);
    let low = 0;
    if (flight !== null) {
      const up = ease((flight - FLIGHT_LENGTH + LANDING) / LANDING);
      mix(seen, fly(flight, camera.aspect, goal), above, up); low = 1 - up;
    } else if (shot) {
      const t = ease(shot.age / shot.length);
      if (shot.up) mix(seen, shot.from, above, t); else mix(seen, shot.from, shot.to(goal), t);
      seen.eye.y += Math.sin(Math.PI * t) * shot.lift;
      low = shot.low + ((shot.up ? 0 : 1) - shot.low) * t;
    } else mix(seen, above, above, 0);
    // A close camera needs to see what is right in front of it; a distant one measures depth better without.
    const near = low > 0 ? .8 : 20;
    if (camera.fov !== seen.fov || camera.near !== near) { camera.fov = seen.fov; camera.near = near; camera.updateProjectionMatrix(); }
    world.horizon(low, Math.max(0, seen.eye.distanceTo(seen.look) - DEEP), 1 - swoop);
    camera.position.copy(seen.eye); camera.lookAt(seen.look); camera.updateMatrixWorld();
    return low;
  }
  /** Flies from wherever the camera is now. Without `to` it goes back to the usual view. */
  function take(to, length, lift = 0) { const low = aim(); shot = { from: mix(pose(), seen, seen, 0), low, to, up: !to, age: 0, length, lift }; wake(); }
  function skip() {
    if (flight === null) return;
    if (covered()) return;
    take(null, 1.2); flight = null; land();
  }
  function land() { landed = time + .35; named = 0; onFilm('land'); sound('slam', { duck: 1.6 }); }

  let bright = 1;
  function draw() {
    const low = aim(), shine = flight === null ? 1 : cut(flight);
    if (shine !== bright) { bright = shine; canvas.style.filter = shine < 1 ? `brightness(${shine.toFixed(3)})` : ''; }
    // Names pop up one after another once the camera has arrived, from the middle outwards.
    const shown = low > .04 ? 0 : time < landed ? 0 : Math.floor((time - landed) / .07) + 1;
    for (const [i, spot] of byMiddle.entries()) {
      const label = labels.get(spot.id);
      if (!label) continue;
      place.copy(spot.top).project(camera);
      const x = (place.x + 1) / 2 * width, y = (1 - place.y) / 2 * height;
      label.style.translate = `calc(${x.toFixed(1)}px - 50%) calc(${y.toFixed(1)}px - 100%)`; // Not a transform: `scale` would move that as well.
      label.style.zIndex = Math.round(spot.top.z + 30);
      const visible = i < shown && x > -60 && x < width + 60;
      label.style.visibility = visible ? 'visible' : 'hidden';
      if (i < shown && i >= named) { named = i + 1; if (Number.isFinite(landed)) { label.dataset.pop = ''; if (visible) sound('pop', { gain: .5, rate: .9 + i * .035, pan: spot.top.x / 34 }); } }
    }
    world.before(renderer, camera, seen.look, time);
    // From above everything is sharp; close to a building, what lies behind it goes soft.
    if (finish) finish.render(scene, camera, { focus: seen.eye.distanceTo(seen.look), blur: low * Math.min(1, 9 / seen.eye.distanceTo(seen.look)), time, night: dark }); else renderer.render(scene, camera);
  }

  function step(now) {
    frame = 0;
    if (ended || !visible || document.hidden) return;
    const gap = before ? now - before : 1000 / 60, dt = Math.min(.05, gap / 1000), alive = moving() && !calm;
    if (before) pace(now - before);
    before = now;
    if (alive) time += dt;
    if (!alive) {
      lean.x = lean.y = swoop = 0;
      if (flight !== null) { flight = null; onFilm('land'); }
      landed = -Infinity;
      if (shot) shot.age = shot.length;
    } else if (!covered()) {
      swoop = Math.max(0, swoop - dt / 2.6);
      if (landed === Infinity && flight === null && swoop < .25) landed = time;
      if (flight !== null) {
        if (!flight) { onFilm('fly'); sound('fly', { late: 1 }); }
        flight += dt;
        if (landed === Infinity && flight > FLIGHT_LENGTH - .9) land();
        if (flight >= FLIGHT_LENGTH) flight = null;
      }
    }
    if (shot) { shot.age += dt; if (shot.up && shot.age >= shot.length) shot = null; }
    // A result that arrives while the village is hidden, or during the swoop, is celebrated afterwards.
    if (cheering && !alive) cheering = null;
    if (cheering && !swoop && !entering && flight === null && !shot) { sound('fanfare', { duck: 3.6 }); world.cheer(cheering); wanted.x = world.buildings.get(cheering).group.position.x; keepInside(); cheering = null; }
    // Sparks set off when nothing else is going on. If the animation stops, even while they fly, they are there at once.
    if (errand && !alive) arrived();
    if (errand && !errand.sent && !covered() && !swoop && !entering && flight === null && !shot && !cheering) { errand.sent = true; if (!world.bring(errand.ids)) arrived(); }
    for (const key of ['x', 'y']) if (alive) lean[key] += (leaning[key] - lean[key]) * damp(3, dt);
    if (!drag && Math.abs(glide) > .02) { wanted.x += glide * dt; glide *= Math.exp(-4 * dt); keepInside(); }
    let settled = true;
    for (const key of ['x', 'z', 'zoom']) {
      const gap = wanted[key] - view[key];
      view[key] = Math.abs(gap) < .001 || !alive ? wanted[key] : view[key] + gap * damp(drag ? 18 : 6, dt);
      if (Math.abs(gap) >= .001) settled = false;
    }
    for (const spot of spots) {
      const goal = spot.id === entering ? 1.4 : spot.id === hovered ? 1 : 0;
      spot.swell += (goal - spot.swell) * (alive ? damp(13, dt) : 1);
      spot.building.group.scale.setScalar(world.size(spot.id) * (1 + spot.swell * .06));
    }
    // Nightfall takes two seconds at any frame rate.
    if (dark !== darkGoal) dim(alive ? THREE.MathUtils.clamp(dark + Math.sign(darkGoal - dark) * gap / 2000, 0, 1) : darkGoal);
    if (alive || settling) world.tick(time);
    settling = false;
    draw();
    // With animation off, draw only while something is still changing.
    if (alive || !settled || drag || (shot && shot.age < shot.length)) frame = requestAnimationFrame(step); else before = 0;
  }
  function wake() {
    if (frame || ended) return;
    before = 0;
    frame = requestAnimationFrame(step);
  }

  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), hit = new THREE.Vector3();
  function at(event) {
    const bounds = canvas.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
    ray.setFromCamera(pointer, camera);
    // The sparks are small, so a tap close by counts.
    for (const { id } of spots) {
      const spark = world.spark(id);
      if (!spark) continue;
      place.copy(spark).project(camera);
      if (Math.hypot((place.x - pointer.x) * width, (place.y - pointer.y) * height) < 44) return id;
    }
    let nearest = Infinity, found = null;
    for (const spot of spots) if (ray.ray.intersectBox(spot.box, hit)) {
      const range = hit.distanceToSquared(camera.position);
      if (range < nearest) { nearest = range; found = spot.id; }
    }
    return found;
  }
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0));
  /** Something flies up from where the ground or the sea was tapped. */
  function poke() {
    // Try the lawn first, then the beach, then the water.
    let kind = null;
    for (const [level, high] of [[LAWN, 0], [SAND, -.75], [WATER, world.land.sea]]) {
      floor.constant = -high;
      if (!ray.ray.intersectPlane(floor, hit)) return;
      if (level === WATER || world.land.height(hit.x, hit.z) > high - .4) { kind = level; break; }
    }
    world.poke(hit.x, hit.z, kind);
    sound(['splash', 'thud', 'rustle'][kind], { pan: hit.x / 34, rate: .9 + Math.abs(Math.sin(hit.x * 7)) * .25 });
  }
  function hover(id) {
    if (hovered === id || shot || flight !== null) return;
    labels.get(hovered)?.removeAttribute('data-hover');
    labels.get(id)?.setAttribute('data-hover', '');
    hovered = id;
    if (id) sound('hover', { pan: labels.has(id) ? world.buildings.get(id).group.position.x / 34 : 0 });
    canvas.style.cursor = id ? 'pointer' : 'grab';
    wake();
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button || drag || entering || shot || flight !== null) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: event.clientX, top: event.clientY, moved: false, at: event.timeStamp };
    glide = 0;
    canvas.setPointerCapture(event.pointerId);
  }, listen);
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) { if (event.pointerType === 'mouse' && !entering) hover(at(event)); return; }
    if (!drag.moved && Math.hypot(event.clientX - drag.start, event.clientY - drag.top) < 7) return;
    if (!drag.moved) { drag.moved = true; hover(null); canvas.style.cursor = 'grabbing'; }
    const units = 2 * fit / view.zoom * Math.tan(THREE.MathUtils.degToRad(LENS / 2)) / height;
    const dx = (drag.x - event.clientX) * units, dz = (drag.y - event.clientY) * units / Math.sin(tilt);
    const elapsed = Math.max(8, event.timeStamp - drag.at) / 1000;
    glide = clamp(dx / elapsed, -40, 40);
    wanted.x += dx; wanted.z += dz;
    Object.assign(drag, { x: event.clientX, y: event.clientY, at: event.timeStamp });
    keepInside(); wake();
  }, listen);
  canvas.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    const { moved, at: last } = drag;
    drag = null;
    canvas.style.cursor = 'grab';
    if (moved) { if (event.timeStamp - last > 90) glide = 0; wake(); return; }
    const id = at(event);
    if (id) onEnter(id); else if (!calm && moving()) poke();
  }, listen);
  for (const type of ['pointercancel', 'lostpointercapture']) canvas.addEventListener(type, event => { if (drag?.id === event.pointerId) { drag = null; glide = 0; } }, listen);
  // The whole window counts, because buttons and labels lie over the canvas.
  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    leaning.x = event.clientX / innerWidth * 2 - 1; leaning.y = event.clientY / innerHeight * 2 - 1;
  }, { ...listen, passive: true });
  canvas.addEventListener('pointerleave', () => { if (!drag) hover(null); }, listen);
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); if (!ended) onLost(); }, listen);
  document.addEventListener('visibilitychange', wake, listen);
  // Any tap, key or scroll ends the opening flight.
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchmove']) window.addEventListener(type, skip, { ...listen, capture: true, passive: true });
  const size = new ResizeObserver(resize), sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); });

  if (film) onFilm('wait');
  world.tick(0);
  size.observe(canvas); sight.observe(canvas);
  resize();

  return {
    ready: world.ready, hover,
    /** Makes it night or day. */
    sky(night) {
      if (wantsNight === night) return;
      wantsNight = night;
      // The other hour's light may still be on its way.
      island.hour(night).then(() => {
        if (ended || wantsNight !== night || darkGoal === +night) return;
        darkGoal = +night; settling = true;
        if (night && moving() && !calm) world.celebrate();
        wake();
      }, () => { /* It stays as it is. */ });
    },
    /** Lights up these buildings, and no others. */
    live(ids) { world.live(ids); settling = true; wake(); },
    /** Celebrates a result with fireworks over a building. */
    cheer(id) { cheering = id; wake(); },
    /** Sends the sparks of the places in `ids` to the lamp. `all` are then in it, and `light` says that this lights it. */
    bring(ids, all, light) { errand = { ids, all, light }; wake(); },
    /** Brings a building into view, for keyboard focus on its label. */
    show(id) {
      const spot = spots.find(s => s.id === id);
      if (!spot || entering || shot || flight !== null) return;
      wanted.x = spot.top.x; keepInside(); hover(id); wake();
    },
    enter(id) {
      const spot = spots.find(s => s.id === id);
      if (!spot) return;
      entering = id; glide = 0; flight = null;
      take(out => closeUp(spot, 0, camera.aspect, false, out), 1.05);
    },
    /** Flies to a building and drifts round it, for the tour. `null` goes back up. */
    visit(id) {
      const spot = id === 'lamp' ? lamp : spots.find(s => s.id === id), start = time;
      hover(null); flight = null; landed = -Infinity;
      if (spot) take(out => closeUp(spot, time - start, camera.aspect, true, out), 2.4, shot ? 5 : 0);
      else if (shot) take(null, 2);
    },
    leave() { entering = shot = null; Object.assign(wanted, { x: 0, z: 0, zoom: 1 }); Object.assign(view, wanted); hover(null); wake(); },
    zoom(by) { wanted.zoom = clamp(wanted.zoom * by, 1, 2.2); keepInside(); wake(); },
    dispose() {
      ended = true;
      cancelAnimationFrame(frame); abort.abort(); size.disconnect(); sight.disconnect();
      world.dispose(); finish?.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
