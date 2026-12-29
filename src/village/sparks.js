import * as THREE from 'three';
import { inked } from './lively';
import { lights } from './night';

const FLIGHT = 1.7, GAP = .3;

/**
 * The lost sparks of the great lamp: a glowing crystal in front of every building whose spark has not been found.
 * `spots` are { id, x, y, z }, `goal` is the middle of the lamp. `onHome(left)` runs as each found spark reaches the lamp.
 */
export function createSparks(scene, spots, goal, dark, onHome) {
  const facets = ['#fffbe0', '#ffe27a', '#ffc02c', '#fff1a8', '#ff9f1c', '#ffd75a'];
  let turn = 0;
  // A cut crystal: a tall point above and below a belt of eight facets.
  const gem = inked(new THREE.LatheGeometry([[0, -.5], [.17, -.16], [.21, .06], [.12, .3], [0, .5]].map(p => new THREE.Vector2(...p)), 8).toNonIndexed(), () => new THREE.Color(facets[Math.floor(turn++ / 3) * 5 % facets.length]).multiplyScalar(1.1 + (Math.floor((turn - 1) / 3) * 7 % 5) * .55));
  const gems = new THREE.InstancedMesh(gem, new THREE.MeshBasicMaterial({ vertexColors: true }), Math.max(1, spots.length)), body = new THREE.Object3D(), time = { value: 0 };
  gems.frustumCulled = false;
  const halos = lights({ position: [new Array(spots.length * 3).fill(-90), 3] }, { dark, time }, `uniform float dark; uniform float time; varying float vGlow;
    void main() { vGlow = mix(.6, .95, dark) * (.86 + .14 * sin(time * 3. + position.x)); place(position, 3.8); }`, `varying float vGlow;
    void main() { vec2 p = (gl_PointCoord - .5) * 2.; float soft = max(0., 1. - length(p)), ray = max(0., 1. - abs(p.x) * 14.) * max(0., 1. - abs(p.y)) + max(0., 1. - abs(p.y) * 14.) * max(0., 1. - abs(p.x));
      gl_FragColor = vec4((vec3(1., .72, .22) * soft * soft + vec3(1., .95, .7) * ray * ray * .55) * vGlow, 1.); }`);
  scene.add(gems, halos);
  // 0 while a spark waits at its building, a time of departure once it is on its way, and Infinity when it is home.
  const left = new Map(spots.map(({ id }) => [id, 0]));
  let away = 0;
  const place = (i, x, y, z, size, t) => {
    body.position.set(x, y, z); body.rotation.y = t * 1.6 + i; body.scale.setScalar(Math.max(.0001, size)); body.updateMatrix();
    gems.setMatrixAt(i, body.matrix); halos.geometry.attributes.position.setXYZ(i, x, size > .2 ? y : -90, z);
  };
  return {
    /** Takes away the sparks in `ids` without a show. */
    clear(ids) { for (const id of left.keys()) left.set(id, ids.includes(id) ? Infinity : 0); },
    /** Sends the sparks in `ids` home, one after another. */
    send(ids) { const news = ids.filter(id => left.get(id) === 0); away = news.length; news.forEach((id, i) => left.set(id, time.value + .2 + i * GAP)); return news.length ? FLIGHT + .2 + news.length * GAP : 0; },
    /** Where the spark of a building is, for tapping it; null once it is gone. */
    at(id) { return left.get(id) === 0 ? spots.find(spot => spot.id === id) : null; },
    tick(t) {
      time.value = t;
      spots.forEach(({ id, x, y, z }, i) => {
        const start = left.get(id), age = start ? (t - start) / FLIGHT : 0;
        if (start === Infinity) { place(i, x, -90, z, 0, t); return; }
        if (!start || age < 0) { place(i, x, y + Math.sin(t * 1.9 + i * 1.3) * .22, z, 1 + Math.sin(t * 3.1 + i) * .05, t); return; }
        if (age < 1) {
          const u = age * age * (3 - 2 * age), arch = Math.sin(Math.PI * u) * 9;
          place(i, x + (goal.x - x) * u + Math.sin(age * 9) * (1 - age) * .7, y + (goal.y - y) * u + arch, z + (goal.z - z) * u, 1.25 - u * .7, t * 3); return;
        }
        left.set(id, Infinity); place(i, x, -90, z, 0, t); onHome(--away);
      });
      gems.instanceMatrix.needsUpdate = halos.geometry.attributes.position.needsUpdate = true;
    },
  };
}
