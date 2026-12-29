import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createLively, inked } from './lively';
import { lights } from './night';
import { TAU, seeded } from './random';

/** GLSL: gusts of wind that roll over the island from left to right, from 0 to 1. */
const GUST = 'float gust(vec2 at, float t) { return smoothstep(.1, 1.3, sin(at.x * .1 + at.y * .04 - t * .8) + .45 * sin(at.x * .23 - at.y * .17 - t * 1.3)); }';

/** A hot-air balloon: gores that bulge between their seams, a skirt, a wicker basket on its ropes and two people. */
function balloon(one, two) {
  const line = [[.5, 0], [.78, .5], [1.35, 1.35], [1.95, 2.4], [2.38, 3.5], [2.5, 4.5], [2.32, 5.5], [1.85, 6.35], [1.1, 6.95], [.4, 7.2], [0, 7.24]].map(([x, y]) => new THREE.Vector2(x, y));
  const skin = new THREE.LatheGeometry(new THREE.SplineCurve(line).getPoints(34), 144), at = skin.attributes.position, gore = p => (Math.atan2(p.x, p.z) / TAU + 1) * 24 % 24;
  for (let i = 0; i < at.count; i++) { const p = new THREE.Vector3().fromBufferAttribute(at, i), swell = 1 + .035 * Math.abs(Math.sin(gore(p) % 1 * Math.PI)) * Math.min(1, p.y / 2); at.setXYZ(i, p.x * swell, p.y + 2.3, p.z * swell); }
  skin.computeVertexNormals();
  const tube = (a, b, r, ink) => { const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, from.distanceTo(to), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize())); g.translate(...from.lerp(to, .5)); return inked(g, ink); };
  const parts = [inked(skin, p => { const band = Math.floor(gore(p)), y = p.y - 2.3; return y > 3.2 && y < 3.9 ? '#e9e2d2' : (band + Math.floor(y / 1.2)) % 3 === 0 ? two : band % 2 ? one : '#efe8da'; }), inked(new THREE.BoxGeometry(1.1, .8, 1.1, 1, 6, 1).translate(0, .42, 0), p => Math.round(p.y * 9) % 2 ? '#8d6236' : '#6f4a26'), inked(new THREE.TorusGeometry(.68, .06, 6, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4).scale(1.08, 1, 1.08).translate(0, .84, 0), '#4a2f18'), inked(new THREE.CylinderGeometry(.13, .17, .3, 10).translate(0, 1.95, 0), '#8c9097')];
  for (const x of [-1, 1]) for (const z of [-1, 1]) parts.push(tube([x * .52, .85, z * .52], [x * .3, 2.35, z * .3], .022, '#2b2b2b'));
  for (const [x, z, coat] of [[-.22, .1, one], [.24, -.08, '#39434f']]) parts.push(inked(new THREE.CapsuleGeometry(.13, .34, 4, 10).translate(x, .92, z), coat), inked(new THREE.SphereGeometry(.1, 12, 9).translate(x, 1.3, z), '#8a5a3c'), inked(new THREE.SphereGeometry(.108, 12, 6, 0, TAU, 0, 1.6).translate(x, 1.315, z - .012), '#17120e'));
  return mergeGeometries(parts.map(part => part.index ? part.toNonIndexed() : part).map(part => { part.deleteAttribute('uv'); return part; }));
}

/** A bird with its wings spread: a slim body, and wings that taper and bend back. */
function bird(top, tip) {
  const wing = new THREE.BufferGeometry(), at = [], line = [[0, .13, 0], [.32, .13, .05], [.68, .1, .02], [1.02, .055, -.1], [1.3, .012, -.26]];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const [x, w, z] = line[i], [X, W, Z] = line[i + 1], y = x * .16, Y = X * .16 - (i > 2 ? .03 : 0), a = [s * x, y, z + w], b = [s * x, y, z - w], c = [s * X, Y, Z + W], d = [s * X, Y, Z - W]; at.push(...a, ...b, ...c, ...b, ...d, ...c); }
  wing.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); wing.computeVertexNormals();
  const body = new THREE.SphereGeometry(.1, 10, 8).scale(1, .85, 3.1).toNonIndexed(); body.deleteAttribute('uv');
  return mergeGeometries([inked(wing, p => Math.abs(p.x) > .95 ? tip : top), inked(body, p => p.z > .24 ? '#c79a3a' : top)]);
}

/**
 * What the air carries besides clouds: gulls, a flight of geese, balloons, and petals by day or fireflies by night.
 * `air` is shared with the ground, which draws the balloons' shadows.
 */
export function createWeather(scene, air, detail) {
  const random = seeded(64), { time: wind, dark } = air, body = new THREE.Object3D(), GULLS = 7, GEESE = 9, painted = createLively(air, { rough: .7 });
  const flock = new THREE.InstancedMesh(bird('#e9ebee', '#3b3f46'), painted, GULLS + GEESE); flock.frustumCulled = false; scene.add(flock);
  function fly(t) {
    const flap = (i, x, y, z, turn, bank, size, beat) => {
      // They beat their wings for a while, then glide.
      const glide = THREE.MathUtils.smoothstep(Math.sin(t * .5 + i * 1.9), -.2, .4); body.position.set(x, y, z); body.rotation.set(0, turn, bank); body.scale.set(size, size * (1.2 + Math.sin(t * beat + i * 2) * 3.2 * glide), size);
      body.updateMatrix(); flock.setMatrixAt(i, body.matrix);
    };
    for (let i = 0; i < GULLS; i++) {
      const a = t * (.16 + i * .012) + i * 2.3, r = 9 + i * 1.5;
      flap(i, (i % 2 ? 24 : -27) + Math.cos(a) * r, 9 + Math.sin(t * .5 + i) * 1.1, 12 + Math.sin(a) * r * .7, -a, Math.sin(a) * .3, .42, 8);
    }
    // A wedge of geese crosses the island every half minute, from alternate sides.
    const trip = Math.floor(t / 30), way = trip % 2 ? -1 : 1, x = way * ((t % 30) * 6.5 - 62);
    for (let i = 0; i < GEESE; i++) { const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1; flap(GULLS + i, x - way * row * 1.1, 19.5 + Math.sin(t * .9 + i) * .25, 9 - (x * way + 62) * .16 + side * row * .85, way * Math.PI / 2, 0, .55, 7); }
    flock.instanceMatrix.needsUpdate = true;
  }

  // Each balloon drifts round a long loop above the back of the island. [middle x, z, reach x, z, height, seconds, start]
  const cloth = createLively(air, { glow: .9, rough: .75 });
  const rides = [['#b3261c', '#d99a1e', -3, -17, 33, 4, 9.4, 170, .61], ['#1f4f9c', '#c8553a', 3, -16, 31, 5, 11.6, 210, .04]].map(([one, two, x, z, wide, deep, height, lap, start], n) => {
    const mesh = new THREE.Mesh(balloon(one, two), cloth), size = .62; mesh.scale.setScalar(size); scene.add(mesh);
    return t => {
      const a = (t / lap + start) * TAU;
      mesh.position.set(x + Math.cos(a) * wide, height + Math.sin(t * .35 + n * 2) * .8, z + Math.sin(a) * deep);
      mesh.rotation.set(Math.sin(t * .6 + n) * .025, t * .05 + n, Math.cos(t * .5 + n) * .025);
      // The burner fires for a moment now and then, which shows after dark.
      cloth.uniforms.glow.value = .5 + 1.4 * THREE.MathUtils.smoothstep(Math.sin(t * .9), .55, .8);
      // The sun stands to the left and in front, so shadows fall right and back.
      air.floats.value[n].set(mesh.position.x + mesh.position.y * 1.29, mesh.position.z - mesh.position.y * .58, 2.4 * size);
    };
  });

  // Petals and leaves on the wind. Each crosses the island and starts again; the shader does all the moving.
  const PETALS = Math.round(130 * detail), FLIES = Math.round(120 * detail), many = (n, draw) => Array.from({ length: n }, draw).flat();
  const petals = lights({ position: [many(PETALS, () => [random() * 90, random(), (random() - .5) * 46]), 3], seed: [many(PETALS, () => random()), 1] }, { time: wind, dark }, `
    attribute float seed; uniform float time; uniform float dark; varying vec4 vInk; varying vec2 vTurn; ${GUST}
    void main() {
      float x = mod(position.x + time * (2.4 + seed * 2.2), 90.) - 45.;
      vec3 at = vec3(x, 1. + position.y * 7. + sin(time * (.6 + seed * .7) + seed * 40.) * .9, position.z + sin(time * .5 + seed * 25.) * 2.2);
      at.y += gust(at.xz, time) * 1.8;
      vInk = vec4(seed < .62 ? vec3(.72, .1, .14) : seed < .78 ? vec3(.8, .55, .16) : vec3(.35, .42, .1), smoothstep(45., 36., abs(x)) * (1. - dark) * smoothstep(2., 6., distance(at, cameraPosition)));
      vTurn = vec2(time * (1.2 + seed * 2.4) + seed * 30., .25 + .75 * abs(sin(time * (1.7 + seed * 1.5) + seed * 12.)));
      place(at, .2 + seed * .12);
    }`, `
    varying vec4 vInk; varying vec2 vTurn;
    void main() { vec2 p = gl_PointCoord - .5; float c = cos(vTurn.x), s = sin(vTurn.x); p = mat2(c, s, -s, c) * p * 2.; p.y /= .62 * vTurn.y;
      float body = smoothstep(1., .8, length(p)); gl_FragColor = vec4(vInk.rgb * (.86 + .2 * p.x), body * vInk.a);
    }`, THREE.NormalBlending);
  const flies = lights({ position: [many(FLIES, () => { const a = random() * TAU, out = Math.sqrt(random()) * .93, x = Math.cos(a) * 31, z = Math.sin(a) * 18; return [x * out, .9 + random() * 2.4, z * out]; }), 3] }, { time: wind, dark }, `
    uniform float time; uniform float dark; varying float vGlow;
    void main() {
      float own = position.x * 3.7 + position.z * 5.3;
      vGlow = dark * pow(max(0., sin(time * 1.4 + own)), 2.);
      place(position + vec3(sin(time * .5 + own) * 1.6, sin(time * .8 + own * 2.) * .6, cos(time * .43 + own) * 1.3), .8);
    }`, `
    varying float vGlow;
    void main() { float r = length(gl_PointCoord - .5) * 2., soft = max(0., 1. - r); gl_FragColor = vec4(mix(vec3(.55, 1., .16), vec3(1., 1., .75), smoothstep(.35, 0., r)) * (soft * soft * .75 + smoothstep(.3, .1, r)) * vGlow, 1.); }`);
  scene.add(petals, flies);

  return {
    light(value) { flock.visible = value < .5; petals.visible = value < .98; flies.visible = value > .02; },
    tick(t) { for (const move of rides) move(t); if (flock.visible) fly(t); },
  };
}
