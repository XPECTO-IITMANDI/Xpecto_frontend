import * as THREE from 'three';
import { createWorld } from './world';

// A long lens from high up, as strategy games use.
const PITCH = .8, FOV = 22;
const clamp = THREE.MathUtils.clamp;
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);

/**
 * Draws the village on `canvas` and keeps each HTML label above its building.
 * labels: Map of destination id -> element. moving(): false while animation should hold still.
 * onEnter(id) runs on a tap or click; onLost() when WebGL goes away. `night` is whether it opens after dark.
 * covered(): true while the loading screen hides the village. The camera swoops in once it is gone.
 */
export function openVillage(canvas, { places, labels, moving, onEnter, onLost, night = false, covered = () => false }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 20, 420);
  const day = new THREE.Color('#2a9fd6'), late = new THREE.Color('#0a1a52');
  scene.background = day.clone();
  const world = createWorld(scene, places, Math.min(screen.width, screen.height) < 700 ? .6 : 1);

  const abort = new AbortController(), listen = { signal: abort.signal };
  const spots = places.map(place => {
    const building = world.buildings.get(place.id);
    const box = new THREE.Box3().setFromObject(building.group);
    return { id: place.id, building, box, top: new THREE.Vector3(place.at[0], building.label * world.size(place.id) + .3, place.at[1]), swell: 0 };
  });

  // The camera looks at `view` from a distance of `fit` / zoom; `wanted` is where it is heading.
  const view = { x: 0, z: 0, zoom: .82 }, wanted = { x: 0, z: 0, zoom: 1 };
  let fit = 50, width = 1, height = 1, rest = 0, limit = 0, time = 0, before = 0, frame = 0;
  // Counting starts below zero, because the first frames are always slow.
  let thin = 1, frames = -40, spent = 0, crawl = -8, calm = false;
  // The camera leans towards the mouse, sways a little on its own, and starts low and far off when `swoop` is 1.
  const lean = { x: 0, y: 0 }, leaning = { x: 0, y: 0 };
  let swoop = covered() ? 1 : 0, cheering = null;
  let drag = null, glide = 0, hovered = null, entering = null, visible = true, ended = false;

  let dark = night ? 1 : 0, darkGoal = dark, settling = false;
  function dim(to) { dark = to; world.light(dark); scene.background.lerpColors(day, late, dark); }
  dim(dark);

  const place = new THREE.Vector3();
  function resize() {
    width = Math.max(1, canvas.clientWidth); height = Math.max(1, canvas.clientHeight);
    camera.aspect = width / height;
    const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    // Wide screens show the whole island. Narrow ones fill the height and pan sideways.
    const across = 38.5 / (half * camera.aspect), deep = 78;
    fit = clamp(across, deep, 125);
    limit = Math.max(0, 33 - fit * half * camera.aspect * .84);
    rest = camera.aspect < 1 ? -4.6 : -1.1;
    camera.updateProjectionMatrix();
    fill();
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    keepInside();
    // Resizing clears the canvas, so draw before the browser shows it.
    draw(); wake();
  }
  function fill() {
    // Below three quarters of a screen pixel the picture turns to mush, and gains little speed.
    renderer.setPixelRatio(Math.max(.75, Math.min(window.devicePixelRatio || 1, width < 700 ? 1.6 : 1.75) * thin));
    renderer.setSize(width, height, false);
  }
  /** Slow machines draw fewer pixels. Where frames still crawl, the village holds still and is redrawn only when something changes. */
  function pace(gap) {
    crawl = gap > 120 ? crawl + 1 : Math.max(Math.min(crawl, 0), crawl - 1);
    if (crawl > 8 && !calm) { calm = true; thin = 1; fill(); }
    if (++frames > 0) spent += gap;
    if (frames < 20) return;
    if (!calm && spent / frames > 45 && thin > .5) { thin *= .8; fill(); }
    frames = spent = 0;
  }
  function keepInside() {
    const room = limit + 15 * (1 - 1 / Math.max(1, wanted.zoom));
    if (!entering) { wanted.x = clamp(wanted.x, -room, room); wanted.z = clamp(wanted.z, wanted.zoom > 1.05 ? -10 : 0, wanted.zoom > 1.05 ? 9 : 0); }
  }

  function draw() {
    const z = view.z + rest, far = swoop ** 3, close = 1 / view.zoom;
    const yaw = (lean.x * .075 + Math.sin(time * .17) * .04) * close - far * .55, pitch = PITCH + lean.y * .035 * close - far * .26, distance = fit * close * (1 + far * .35);
    camera.position.set(view.x + Math.sin(yaw) * Math.cos(pitch) * distance, Math.sin(pitch) * distance, z + Math.cos(yaw) * Math.cos(pitch) * distance);
    camera.lookAt(view.x, 1.5, z);
    camera.updateMatrixWorld();
    for (const spot of spots) {
      const label = labels.get(spot.id);
      if (!label) continue;
      place.copy(spot.top).project(camera);
      const x = (place.x + 1) / 2 * width, y = (1 - place.y) / 2 * height;
      label.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      label.style.zIndex = Math.round(spot.top.z + 30);
      // Names appear once the opening swoop has settled.
      label.style.visibility = swoop > .25 || x < -60 || x > width + 60 ? 'hidden' : 'visible';
    }
    renderer.render(scene, camera);
  }

  function step(now) {
    frame = 0;
    if (ended || !visible || document.hidden) return;
    const gap = before ? now - before : 1000 / 60, dt = Math.min(.05, gap / 1000), alive = moving() && !calm;
    if (before) pace(now - before);
    before = now;
    if (alive) time += dt;
    if (!alive) lean.x = lean.y = swoop = 0;
    else if (!covered()) swoop = Math.max(0, swoop - dt / 2.6);
    // A result that arrives while the village is hidden, or during the swoop, is celebrated afterwards.
    if (cheering && !alive) cheering = null;
    if (cheering && !swoop && !entering) { world.cheer(cheering); wanted.x = world.buildings.get(cheering).group.position.x; keepInside(); cheering = null; }
    for (const key of ['x', 'y']) if (alive) lean[key] += (leaning[key] - lean[key]) * damp(3, dt);
    if (!drag && Math.abs(glide) > .02) { wanted.x += glide * dt; glide *= Math.exp(-4 * dt); keepInside(); }
    let settled = true;
    for (const key of ['x', 'z', 'zoom']) {
      const gap = wanted[key] - view[key];
      view[key] = Math.abs(gap) < .001 || !alive ? wanted[key] : view[key] + gap * damp(entering ? 5 : drag ? 18 : 6, dt);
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
    if (alive || !settled || drag) frame = requestAnimationFrame(step); else before = 0;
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
    let nearest = Infinity, found = null;
    for (const spot of spots) if (ray.ray.intersectBox(spot.box, hit)) {
      const range = hit.distanceToSquared(camera.position);
      if (range < nearest) { nearest = range; found = spot.id; }
    }
    return found;
  }
  function hover(id) {
    if (hovered === id) return;
    labels.get(hovered)?.removeAttribute('data-hover');
    labels.get(id)?.setAttribute('data-hover', '');
    hovered = id;
    canvas.style.cursor = id ? 'pointer' : 'grab';
    wake();
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button || drag || entering) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: event.clientX, top: event.clientY, moved: false, at: event.timeStamp };
    glide = 0;
    canvas.setPointerCapture(event.pointerId);
  }, listen);
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) { if (event.pointerType === 'mouse' && !entering) hover(at(event)); return; }
    if (!drag.moved && Math.hypot(event.clientX - drag.start, event.clientY - drag.top) < 7) return;
    if (!drag.moved) { drag.moved = true; hover(null); canvas.style.cursor = 'grabbing'; }
    const units = 2 * fit / view.zoom * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) / height;
    const dx = (drag.x - event.clientX) * units, dz = (drag.y - event.clientY) * units / Math.sin(PITCH);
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
    if (id) onEnter(id);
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
  const size = new ResizeObserver(resize), sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); });

  world.tick(0);
  size.observe(canvas); sight.observe(canvas);
  resize();

  return {
    hover,
    /** Makes it night or day. */
    sky(night) {
      if (darkGoal === +night) return;
      darkGoal = +night; settling = true;
      if (night && moving() && !calm) world.celebrate();
      wake();
    },
    /** Lights up these buildings, and no others. */
    live(ids) { world.live(ids); settling = true; wake(); },
    /** Celebrates a result with fireworks over a building. */
    cheer(id) { cheering = id; wake(); },
    /** Brings a building into view, for keyboard focus on its label. */
    show(id) {
      const spot = spots.find(s => s.id === id);
      if (!spot || entering) return;
      wanted.x = spot.top.x; keepInside(); hover(id); wake();
    },
    enter(id) {
      const spot = spots.find(s => s.id === id);
      if (!spot) return;
      entering = id; glide = 0;
      Object.assign(wanted, { x: spot.top.x, z: spot.top.z - rest, zoom: 2.6 });
      wake();
    },
    leave() { entering = null; Object.assign(wanted, { x: 0, z: 0, zoom: 1 }); Object.assign(view, wanted); hover(null); wake(); },
    zoom(by) { wanted.zoom = clamp(wanted.zoom * by, 1, 2.2); keepInside(); wake(); },
    dispose() {
      ended = true;
      cancelAnimationFrame(frame); abort.abort(); size.disconnect(); sight.disconnect();
      world.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
