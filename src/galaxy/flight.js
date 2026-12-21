import * as THREE from 'three';
import { createWaypointOverlay } from './waypoints';
import { createLanding } from './landing';
import { createWorld } from './world';
import { destinations } from './destinations';
import { disposeScene } from './disposeScene';

const TIERS = ['low', 'medium', 'high'];
const PIXEL_CAPS = [.85, 1.2, 1.65];
const CONTROL_KEYS = new Set(['KeyW','KeyS','KeyA','KeyD','KeyR','KeyF','KeyQ','KeyE','PageUp','PageDown','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter']);
const DOCK_RANGE = 15;
const SPAWN = new THREE.Vector3(0, 1, 32);
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
const clamp = THREE.MathUtils.clamp;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function startFlight({ canvas, marker, planetLabels, vehicle, places, quality, cinematicEntry = false, motionEnabled = () => true, onStatus, onArrive, onFailure }) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: false, powerPreference: 'high-performance'});
  const scene = new THREE.Scene();
  const waypoints = createWaypointOverlay(planetLabels);
  renderer.setClearColor(0x080b17, 0);
  const camera = new THREE.PerspectiveCamera(matchMedia('(pointer: coarse)').matches ? 68 : 57, 1, .15, 2400);
  const landmarks = destinations.map(destination => ({
    destination, center: new THREE.Vector3().fromArray(destination.position), radius: destination.radius,
  }));
  let bodies = landmarks;
  const hullClearance = -new THREE.Box3().setFromObject(vehicle, true).min.y;
  const world = createWorld(scene, destinations, quality, vehicle);
  const ship = world.ship;
  let flightSpeed = 0;
  const forward = new THREE.Vector3(), delta = new THREE.Vector3(), wanted = new THREE.Vector3();
  const follow = new THREE.Vector3(), look = new THREE.Vector3(), projected = new THREE.Vector3();
  const velocity = new THREE.Vector3(), up = new THREE.Vector3(0,1,0);
  const ray = new THREE.Raycaster(), hit = new THREE.Vector3(), pointer = new THREE.Vector2();
  const sphere = new THREE.Sphere();
  const keys = new Set();
  const thrusters = new Set();
  const gestureTravel = new THREE.Vector3(); // Remaining sideways, forward and vertical gesture distances.
  const movement = new THREE.Vector3(), right = new THREE.Vector3();
  let aiming = false;
  const stick = { x: 0, y: 0 };
  let target = bodies[0], mode = 'manual', yaw = 0, pitch = 0, bank = 0, boostTouch = false;
  let drag = null, dx = 0, dy = 0, landing = null, landed = false, paused = false, ended = false;
  let time = 0, ambientTime = 0, previous = 0, lastHud = -10, raf = 0, sampleMs = 0, frames = 0;
  let maxTier = 1, tier = 1, comfortable = 0;
  let entry = cinematicEntry && !reducedMotion() ? 'waiting' : null;
  let entryProgress = 0;
  // The crew station's approach gate lies on this inbound line to the launch point.
  const entryStart = SPAWN.clone().lerp(landmarks.find(body => body.destination.id === 'team').center, .85);
  const abort = new AbortController();
  const opts = {signal: abort.signal};
  ship.position.copy(SPAWN);
  ship.rotation.order = 'YXZ';
  delta.subVectors(target.center, ship.position).normalize();
  yaw = Math.atan2(-delta.x, -delta.z);
  pitch = Math.asin(clamp(delta.y, -1, 1));
  ship.rotation.set(pitch, yaw, 0, 'YXZ');
  camera.position.set(0,2.1,7.9).applyQuaternion(ship.quaternion).add(ship.position);
  look.copy(ship.position).addScaledVector(delta,15); look.y += 1.5;
  camera.lookAt(look);
  const distance = body => Math.max(0, ship.position.distanceTo(body.center) - body.radius);
  const status = () => {
    const heading = THREE.MathUtils.euclideanModulo(Math.round(-THREE.MathUtils.radToDeg(ship.rotation.y)) + 180, 360) - 180;
    onStatus({ id: target.destination.id, mode, landed, entering: !!entry, heading, distance: Math.round(distance(target)), speed: Math.round(flightSpeed), tier: TIERS[tier] });
    lastHud = time;
  };
  function applyTier(value) {
    tier = value;
    world.setQuality(TIERS[tier]);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PIXEL_CAPS[tier]));
  }
  function setQuality(value) {
    maxTier = Math.max(0, TIERS.indexOf(value));
    applyTier(maxTier);
    frames = sampleMs = comfortable = 0;
    status();
  }
  function resize() {
    const width = Math.max(1, canvas.clientWidth), height = Math.max(1, canvas.clientHeight);
    waypoints.resize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
  }
  function clearInput() {
    gestureTravel.set(0,0,0);
    aiming = false;
    thrusters.clear();
    keys.clear(); dx = dy = stick.x = stick.y = 0; boostTouch = false;
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
    drag = null;
  }
  function focus() { canvas.focus({preventScroll:true}); }
  function manual() {
    if (mode === 'landing' || ended) return;
    mode = 'manual';
    status();
  }
  function setPlaces(available) {
    const byId = new Map(available.map(place => [place.id, place]));
    world.showDestinations(new Set(byId.keys()));
    bodies = landmarks.filter(body => byId.has(body.destination.id));
    for (const body of bodies) body.destination = byId.get(body.destination.id);
    if (!bodies.includes(target)) {
      if (landing) {
        scene.remove(landing.pad);
        disposeScene(landing.pad);
        landing = null;
        landed = false;
        canvas.parentElement.style.removeProperty('--entry-depth');
      }
      target = bodies[0];
      mode = 'manual';
    }
    status();
  }
  function select(id) {
    if (mode === 'landing') return;
    target = bodies.find(body => body.destination.id === id) || target;
    aiming = true;
    manual();
  }
  function autopilot(id) {
    if (ended || mode === 'landing') return;
    select(id);
    clearInput();
    mode = 'auto';
    status();
    focus();
  }
  function arrive() {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    onArrive(target.destination.path, target.destination.color);
  }
  function descend(dt) {
    const shot = landing.advance(dt);
    world.update(ambientTime, 0, 0, shot.descent);
    canvas.parentElement.style.setProperty('--entry-depth', shot.fade);
    if (landed !== shot.landed) {
      landed = shot.landed;
      status();
    }
    if (shot.finished) arrive();
  }
  function dock() {
    if (mode === 'landing' || ended || distance(target) > DOCK_RANGE) return;
    clearInput();
    velocity.set(0,0,0);
    flightSpeed = 0;
    landing = createLanding(scene, ship, camera, target, hullClearance, !motionEnabled() || reducedMotion());
    marker.hidden = true;
    mode = 'landing';
    status();
  }
  function pick(e) {
    const rect = canvas.getBoundingClientRect();
    const waypoint = waypoints.at(e.clientX - rect.left, e.clientY - rect.top);
    if (waypoint) { select(waypoint); return; }
    pointer.set(2*(e.clientX-rect.left)/rect.width-1, 1-2*(e.clientY-rect.top)/rect.height);
    ray.setFromCamera(pointer,camera);
    let nearest = Infinity, choice;
    for (const body of bodies) {
      sphere.set(body.center, body.radius * 1.15);
      if (ray.ray.intersectSphere(sphere,hit)) {
        const range = hit.distanceToSquared(camera.position);
        if (range < nearest) { nearest = range; choice = body; }
      }
    }
    if (choice) select(choice.destination.id);
  }
  function queueTravel(sideways, ahead, rise = 0) {
    if (mode === 'auto') manual();
    gestureTravel.z = clamp(gestureTravel.z + rise, -24, 24);
    gestureTravel.x = clamp(gestureTravel.x + sideways, -24, 24);
    gestureTravel.y = clamp(gestureTravel.y + ahead, -32, 32);
  }
  canvas.addEventListener('wheel', e => {
    if (paused || ended || mode === 'landing' || e.ctrlKey || !e.deltaY) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
    queueTravel(0, -e.deltaY * unit * .11);
  }, { ...opts, passive:false });
  canvas.addEventListener('contextmenu', e => e.preventDefault(), opts);
  canvas.addEventListener('pointerdown', e => {
    const looking = e.pointerType === 'mouse' && e.button === 2;
    if (paused || ended || mode === 'landing' || drag || (e.button !== 0 && !looking)) return;
    focus();
    drag = { id:e.pointerId, looking, touch:e.pointerType === 'touch', active:false,
      startX:e.clientX, startY:e.clientY, x:e.clientX, y:e.clientY };
    canvas.setPointerCapture(e.pointerId);
  },opts);
  canvas.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.active) {
      const offset = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      if (offset < (drag.touch ? 8 : 3)) return;
      drag.active = true;
      if (mode === 'auto') manual();
    }
    const across = e.clientX - drag.x, down = e.clientY - drag.y;
    dx += across;
    dy += down;
    aiming = false;
    if (!drag.looking) queueTravel(across * .095, 0, -down * .095);
    drag.x = e.clientX;
    drag.y = e.clientY;
  },opts);
  canvas.addEventListener('pointerup', e => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.active && !drag.looking) pick(e);
    drag = null;
  },opts);
  function cancelDrag(e) {
    if (drag?.id === e.pointerId) drag = null;
  }
  canvas.addEventListener('pointercancel', cancelDrag, opts);
  canvas.addEventListener('lostpointercapture', cancelDrag, opts);
  canvas.addEventListener('keydown', e => {
    if (paused || !CONTROL_KEYS.has(e.code) || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (e.code === 'Enter') { if (!e.repeat) dock(); return; }
    if (mode === 'auto') manual();
    keys.add(e.code);
  },opts);
  canvas.addEventListener('keyup', e => { keys.delete(e.code); },opts);
  canvas.addEventListener('blur',clearInput,opts);
  window.addEventListener('blur',clearInput,opts);
  canvas.addEventListener('webglcontextlost', e => {
    if (ended) return;
    e.preventDefault(); ended = true; cancelAnimationFrame(raf); onFailure();
  },opts);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  function motion(dt) {

    const turning = Number(keys.has('KeyA') || keys.has('ArrowLeft')) - Number(keys.has('KeyD') || keys.has('ArrowRight')) - stick.x;
    const thrust = clamp(Number(keys.has('KeyW') || keys.has('ArrowUp'))
      - Number(keys.has('KeyS') || keys.has('ArrowDown')) - stick.y, -1, 1);
    const lateral = Number(thrusters.has('right') || keys.has('KeyE')) - Number(thrusters.has('left') || keys.has('KeyQ'));
    const lift = Number(thrusters.has('up') || keys.has('PageUp')) - Number(thrusters.has('down') || keys.has('PageDown'));
    const boost = keys.has('Space') || boostTouch;
    let speed = boost ? 77 : thrust * (thrust >= 0 ? 37 : 18);
    let roll = turning * .33 - clamp(dx*.012,-.28,.28);
    if (mode === 'auto') {
      const range = distance(target);
      delta.subVectors(target.center,ship.position).normalize();
      // Steer around intervening planetary bodies on long automatic approaches.
      if (mode === 'auto') {
        for (const body of bodies) {
          if (body === target) continue;
          wanted.subVectors(body.center,ship.position);
          const ahead = wanted.dot(delta);
          if (ahead <= 0 || ahead > Math.min(range,body.radius+30)) continue;
          wanted.addScaledVector(delta,-ahead);
          if (wanted.length() < body.radius+6) {
            if (wanted.lengthSq() < .01) wanted.copy(up);
            delta.addScaledVector(wanted.normalize(),-1.55).normalize();
          }
        }
      }
      const goalYaw = Math.atan2(-delta.x,-delta.z);
      yaw += Math.atan2(Math.sin(goalYaw-yaw),Math.cos(goalYaw-yaw)) * damp(4,dt);
      pitch += (Math.asin(clamp(delta.y,-1,1))-pitch)*damp(4,dt);
      speed = Math.min(100,Math.max(10,range*1.25));
      roll = 0;
    } else {
      if (turning || keys.has('KeyR') || keys.has('KeyF')) aiming = false;
      if (aiming) {
        delta.subVectors(target.center,ship.position).normalize();
        const angle = Math.atan2(-delta.x,-delta.z) - yaw;
        const yawDiff = Math.atan2(Math.sin(angle),Math.cos(angle));
        const pitchDiff = Math.asin(clamp(delta.y,-1,1)) - pitch;
        yaw += yawDiff * damp(9,dt);
        pitch += pitchDiff * damp(9,dt);
        if (Math.abs(yawDiff) + Math.abs(pitchDiff) < .002) aiming = false;
      }
      yaw += turning * 1.65 * dt - dx * .004;
      pitch = clamp(pitch + (Number(keys.has('KeyR'))-Number(keys.has('KeyF')))*1.25*dt - dy*.0035,-1.4,1.4);
    }
    dx = dy = 0;
    ship.rotation.set(pitch,yaw,0,'YXZ');
    forward.set(0,0,-1).applyQuaternion(ship.quaternion);
    wanted.copy(forward).multiplyScalar(speed);
    right.set(1,0,0).applyQuaternion(ship.quaternion);
    if (mode === 'manual') {
      wanted.addScaledVector(right, lateral * 24).addScaledVector(up, lift * 24);
      roll -= lateral * .17;
    }
    velocity.lerp(wanted,damp(3.1,dt));
    // Consume finite swipe/scroll distances; a resting finger never continues driving.
    const portion = damp(12,dt);
    const strafe = clamp(gestureTravel.x * portion, -65*dt, 65*dt);
    const advance = clamp(gestureTravel.y * portion, -80*dt, 80*dt);
    const rise = clamp(gestureTravel.z * portion, -65*dt, 65*dt);
    gestureTravel.z -= rise;
    gestureTravel.x -= strafe;
    gestureTravel.y -= advance;
    movement.copy(velocity).multiplyScalar(dt).addScaledVector(right,strafe).addScaledVector(forward,advance);
    movement.addScaledVector(up,rise);
    ship.position.add(movement);
    // A shallow spherical hull keeps the ship above solid destinations.
    for (const body of bodies) {
      delta.subVectors(ship.position,body.center);
      const radius = body.radius + 2.35;
      if (delta.lengthSq() >= radius*radius) continue;
      delta.normalize(); ship.position.copy(body.center).addScaledVector(delta,radius);
      velocity.addScaledVector(delta,-Math.min(0,velocity.dot(delta)));
    }
    if (ship.position.lengthSq() > 360*360) {
      delta.copy(ship.position).normalize();
      ship.position.copy(delta).multiplyScalar(360);
      velocity.addScaledVector(delta,-Math.max(0,velocity.dot(delta)));
    }
    // Free flight docks at the nearest hull. Autopilot retains its plotted destination.
    const arrival = mode === 'manual'
      ? bodies.reduce((nearest, body) => distance(body) < distance(nearest) ? body : nearest, target)
      : target;
    if (distance(arrival) <= DOCK_RANGE) {
      target = arrival;
      dock();
      return;
    }
    bank += (roll-bank)*damp(7,dt);
    flightSpeed = dt > 0 ? movement.length() / dt : 0;
    world.update(ambientTime,Math.min(1,flightSpeed/65),bank);
    follow.set(0,2.1,7.9).applyQuaternion(ship.quaternion).add(ship.position);
    camera.position.lerp(follow,damp(8,dt));
    look.copy(ship.position).addScaledVector(forward,15); look.y += 1.5;
    camera.lookAt(look);
    camera.updateMatrixWorld();
    waypoints.update(bodies, target, camera, ship);
    // Keep a bearing on the destination even when it is behind the cockpit.
    projected.copy(target.center).applyMatrix4(camera.matrixWorldInverse);
    const behind = projected.z >= -camera.near;
    const depth = Math.max(camera.near, Math.abs(projected.z));
    let x = projected.x * camera.projectionMatrix.elements[0] / depth;
    const y = -projected.y * camera.projectionMatrix.elements[5] / depth;
    if (behind && Math.abs(x) + Math.abs(y) < .001) x = 1;
    const extent = Math.max(Math.abs(x) / .82, Math.abs(y) / .6);
    const offscreen = behind || extent > 1;
    const scale = offscreen ? 1 / extent : 1;
    marker.hidden = false;
    marker.classList.toggle('is-bearing', offscreen);
    marker.style.left = (50 + 50 * x * scale) + '%';
    marker.style.top = (50 + 50 * y * scale) + '%';
    if (offscreen) marker.style.setProperty('--bearing', Math.atan2(y, x * camera.aspect) + 'rad');
  }
  function positionEntry(progress) {
    const eased = progress * progress * (3 - 2 * progress);
    ship.position.lerpVectors(entryStart, SPAWN, eased);
    ship.rotation.set(pitch,yaw,0,'YXZ');
    forward.set(0,0,-1).applyQuaternion(ship.quaternion);
    camera.position.set(0,2.1,7.9).applyQuaternion(ship.quaternion).add(ship.position);
    look.copy(ship.position).addScaledVector(forward,15); look.y += 1.5;
    camera.lookAt(look);
  }
  function finishEntry() {
    if (!entry) return;
    positionEntry(1);
    entry = null;
    status();
    resume();
  }
  function beginEntry() {
    if (entry !== 'waiting') return;
    entry = 'gliding';
    resume();
  }
  function tick(now) {
    if (ended || (paused && entry !== 'gliding') || document.hidden) return;
    const elapsed = previous ? (now-previous)/1000 : 1/60;
    previous = now;
    const dt = Math.min(.05,elapsed);
    time += dt;
    if (motionEnabled()) ambientTime += dt;
    if (entry === 'gliding') {
      entryProgress = Math.min(1, entryProgress + elapsed / 1.65);
      positionEntry(entryProgress);
      world.update(ambientTime, 4 * entryProgress * (1 - entryProgress), 0);
      if (entryProgress === 1) { entry = null; status(); }
    } else if (mode === 'landing') descend(elapsed);
    else motion(dt);
    if (ended) return;
    renderer.render(scene,camera);
    if (time-lastHud >= .16) status();
    sampleMs += Math.min(elapsed,.25)*1000; frames++;
    if (sampleMs > 1850) {
      const average = sampleMs/frames;
      if (average > 28 && tier > 0) { applyTier(tier-1); comfortable = 0; }
      else if (average < 18.5 && tier < maxTier && ++comfortable >= 4) { applyTier(tier+1); comfortable = 0; }
      else if (average >= 18.5) comfortable = 0;
      sampleMs = frames = 0;
    }
    raf = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(raf); previous = 0;
    if (!ended && (!paused || entry === 'gliding') && entry !== 'waiting' && !document.hidden) raf = requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',() => {clearInput(); resume();},opts);
  setPlaces(places); setQuality(quality); resize();
  if (entry) {
    positionEntry(0);
    renderer.render(scene,camera);
  }
  focus(); resume();

  return {
    select, autopilot, manual, dock, focus, setQuality, setPlaces, beginEntry, finishEntry,
    setStick(x,y) { if (mode === 'auto' && (x || y)) manual(); stick.x=x; stick.y=y; },
    setThruster(direction, pressed) {
      if (!pressed) { thrusters.delete(direction); return; }
      if (paused || ended || entry || mode === 'landing') return;
      if (mode === 'auto') manual();
      aiming = false;
      thrusters.add(direction);
    },
    boost(pressed) { if (pressed && mode === 'auto') manual(); boostTouch=pressed; },
    pause(value) { paused=value; clearInput(); resume(); },
    dispose() {
      ended = true;
      cancelAnimationFrame(raf); clearInput(); abort.abort(); observer.disconnect();
      world.dispose(); disposeScene(scene);
      renderer.dispose(); renderer.forceContextLoss(); scene.clear();
    },
  };
}
