import * as THREE from 'three';
import { edge } from './ground';
import { CREAM, GOLD, Kit, WOOD, WOOD_DARK } from './kit';
import { lights } from './night';
import { flame } from './props';
import { TAU, seeded } from './random';

const BALLOONS = 2;

/** GLSL: where drifting clouds and the balloons keep the sun off the ground, from 0 to 1, and what that does to a colour. */
export const SHADE = `
  uniform vec3 floats[${BALLOONS}];
  float puffs(vec2 p) { vec2 i = floor(p), f = fract(p), k = vec2(127.1, 311.7); f = f * f * (3. - 2. * f);
    vec4 h = fract(sin(vec4(dot(i, k), dot(i + vec2(1, 0), k), dot(i + vec2(0, 1), k), dot(i + vec2(1, 1), k))) * 43758.5453);
    return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
  float clouded(vec2 at, float t) { vec2 p = at * .07 - vec2(.15, .04) * t; return smoothstep(.5, .6, puffs(p) * .7 + puffs(p * 2.3 + 5.) * .3); }
  float shade(vec2 at, float t) { float s = clouded(at, t);
    for (int i = 0; i < ${BALLOONS}; i++) s = max(s, smoothstep(floats[i].z, floats[i].z * .7, distance(at, floats[i].xy)));
    return s; }
  vec3 shaded(vec3 color, float s, float dark) { return color * mix(vec3(1.), vec3(.5, .6, .8), s * (1. - dark * .8)); }`;

/** GLSL: gusts of wind that roll over the island from left to right, from 0 to 1. */
export const GUST = 'float gust(vec2 at, float t) { return smoothstep(.1, 1.3, sin(at.x * .1 + at.y * .04 - t * .8) + .45 * sin(at.x * .23 - at.y * .17 - t * 1.3)); }';

/** A striped balloon with its basket, two passengers and a burner. It glows after dark. */
function balloon(color, other) {
  const k = new Kit(), stripe = p => Math.floor(Math.atan2(p.x, p.z) / TAU * 16 + 16) % 2;
  k.turned([[.5, 0], [.8, .5], [1.7, 2], [2.3, 3.4], [2.5, 4.6], [2.25, 5.8], [1.5, 6.7], [.6, 7.15], [0, 7.2]], p => p.y > 2.7 && p.y < 3.6 ? GOLD : stripe(p) ? color : p.y > 6.2 ? other : CREAM, 0, 2.3, 0, { sides: 32, skin: 'cloth', shade: .3, lit: true });
  k.box(1.25, .85, 1.25, WOOD, 0, 0, 0, { round: .16 }).box(1.42, .2, 1.42, WOOD_DARK, 0, .78, 0);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) k.beam([x * .55, .9, z * .55], [x * .4, 2.45, z * .4], .06, WOOD_DARK, { shade: 0 });
    k.ball(.24, x > 0 ? '#ffcf9f' : '#c98d5e', x * .3, 1.28, .3, { sides: 9 }).cyl(.2, .25, .4, x > 0 ? other : color, x * .3, .85, .3, { sides: 9 });
  }
  return k.geometry();
}

/**
 * Everything the air carries: clouds along the mountains, gulls, a flight of geese, balloons, and petals by day or
 * fireflies by night. `paint` is shared with the ground, which draws the balloons' shadows.
 */
export function createWeather(scene, paint, detail) {
  const random = seeded(64), { wind, dark } = paint;
  const white = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#bcd8f5', emissiveIntensity: .42, transparent: true, opacity: .94 });
  // [x, y, z, size, speed]. Those along the mountains cross the whole view; the rest hang about at its edges.
  const clouds = [[-52, 9, -20, 2.5, 0], [54, 9, -16, 2.7, 0], [-50, 8, 17, 2.4, 0], [50, 8, 21, 2.3, 0], [-40, 7.5, -27, 1.5, .8], [2, 9, -29, 1.7, .62], [38, 7, -26.5, 1.3, 1]].map(([x, y, z, size, speed], n) => {
    const k = new Kit();
    for (const [px, py, pz, r] of [[0, 0, 0, 1.35], [1.5, -.2, .2, 1.05], [-1.5, -.25, .1, 1], [2.6, -.45, 0, .65], [-2.6, -.45, .2, .65], [.7, .6, -.2, .95], [-.6, .5, .1, .8], [.4, -.3, .9, .9]]) k.ball(r, '#ffffff', px, py, pz, { sides: 11 });
    const mesh = new THREE.Mesh(k.geometry(), white);
    mesh.scale.set(size, size * .72, size); mesh.position.set(x, y, z);
    scene.add(mesh);
    return t => { mesh.position.x = speed ? (x + t * speed + 60) % 120 - 60 : x + Math.sin(t * .07 + x) * (2 + n * .3); };
  });

  const wing = new Kit(), body = new THREE.Object3D(), GULLS = 7, GEESE = 9;
  for (const s of [-1, 1]) wing.beam([0, 0, 0], [s * .55, .22, -.06], .2, '#ffffff', { deep: .06, shade: 0 }).beam([s * .55, .22, -.06], [s * 1.15, .05, -.2], .15, '#d6deea', { deep: .06, shade: 0 });
  wing.ball(.17, '#ffffff', 0, 0, .05, { sz: 2, shade: 0, sides: 8 });
  const flock = new THREE.InstancedMesh(wing.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }), GULLS + GEESE);
  flock.frustumCulled = false; scene.add(flock);
  function fly(t) {
    const flap = (i, x, y, z, turn, bank, size, beat) => {
      body.position.set(x, y, z); body.rotation.set(0, turn, bank); body.scale.set(size, size * (1 + Math.sin(t * beat + i * 2) * .9), size);
      body.updateMatrix(); flock.setMatrixAt(i, body.matrix);
    };
    for (let i = 0; i < GULLS; i++) {
      const a = t * (.16 + i * .012) + i * 2.3, r = 9 + i * 1.5;
      flap(i, (i % 2 ? 24 : -27) + Math.cos(a) * r, 9 + Math.sin(t + i) * .7, 12 + Math.sin(a) * r * .7, -a, Math.sin(a) * .2, .8, 6);
    }
    // A wedge of geese crosses the island every half minute, from alternate sides.
    const trip = Math.floor(t / 30), way = trip % 2 ? -1 : 1, x = way * ((t % 30) * 6.5 - 62);
    for (let i = 0; i < GEESE; i++) {
      const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
      flap(GULLS + i, x - way * row * 1.5, 15 + Math.sin(t * .9 + i) * .25, 9 - (x * way + 62) * .16 + side * row * 1.15, way * Math.PI / 2, 0, .95, 5);
    }
    flock.instanceMatrix.needsUpdate = true;
  }

  // Each balloon drifts round a long loop above the back of the island. [middle x, z, reach x, z, height, seconds, start]
  const rides = [['#f0473d', '#ffc62b', -3, -17, 33, 4, 7.4, 170, .61], ['#2f74ea', '#ff7ab0', 3, -16, 31, 5, 9.6, 210, .04]].map(([color, other, x, z, wide, deep, height, lap, start], n) => {
    const mesh = new THREE.Mesh(balloon(color, other), paint.solid), [kit, flicker] = flame(0, 1.75, 0, .6), fire = new THREE.Mesh(kit.geometry(), paint.fire), size = .78;
    mesh.scale.setScalar(size); mesh.add(fire); scene.add(mesh);
    return t => {
      const a = (t / lap + start) * TAU;
      mesh.position.set(x + Math.cos(a) * wide, height + Math.sin(t * .35 + n * 2) * .8, z + Math.sin(a) * deep);
      mesh.rotation.set(Math.sin(t * .6 + n) * .035, t * .07 + n, Math.cos(t * .5 + n) * .035);
      // The burner fires for a moment now and then.
      flicker(fire, t); fire.scale.multiplyScalar(.35 + 1.1 * THREE.MathUtils.smoothstep(Math.sin(t * .9 + n * 3), .55, .8));
      // The sun stands to the left and in front, so shadows fall right and back.
      paint.floats.value[n].set(mesh.position.x + mesh.position.y * .75, mesh.position.z - mesh.position.y * .4, 2.4 * size);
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
      vInk = vec4(seed < .62 ? vec3(1., .5, .74) : seed < .78 ? vec3(1., .86, .3) : vec3(.68, .9, .22), smoothstep(45., 36., abs(x)) * (1. - dark));
      vTurn = vec2(time * (1.2 + seed * 2.4) + seed * 30., .25 + .75 * abs(sin(time * (1.7 + seed * 1.5) + seed * 12.)));
      place(at, .66 + seed * .3);
    }`, `
    varying vec4 vInk; varying vec2 vTurn;
    void main() { vec2 p = gl_PointCoord - .5; float c = cos(vTurn.x), s = sin(vTurn.x); p = mat2(c, s, -s, c) * p * 2.; p.y /= .62 * vTurn.y;
      float body = smoothstep(1., .8, length(p)); gl_FragColor = vec4(vInk.rgb * (.86 + .2 * p.x), body * vInk.a);
      #include <colorspace_fragment>
    }`, THREE.NormalBlending);
  const flies = lights({ position: [many(FLIES, () => { const [x, z] = edge(random() * TAU), out = Math.sqrt(random()) * .97; return [x * out, .9 + random() * 2.4, z * out]; }), 3] }, { time: wind, dark }, `
    uniform float time; uniform float dark; varying float vGlow;
    void main() {
      float own = position.x * 3.7 + position.z * 5.3;
      vGlow = dark * pow(max(0., sin(time * 1.4 + own)), 2.);
      place(position + vec3(sin(time * .5 + own) * 1.6, sin(time * .8 + own * 2.) * .6, cos(time * .43 + own) * 1.3), 1.9);
    }`, `
    varying float vGlow;
    void main() { float r = length(gl_PointCoord - .5) * 2., soft = max(0., 1. - r); gl_FragColor = vec4(mix(vec3(.55, 1., .16), vec3(1., 1., .75), smoothstep(.35, 0., r)) * (soft * soft * .75 + smoothstep(.3, .1, r)) * vGlow, 1.); }`);
  scene.add(petals, flies);

  const day = new THREE.Color('#bcd8f5'), night = new THREE.Color('#33479c');
  return {
    light(value) { white.emissive.lerpColors(day, night, value); flock.visible = value < .5; petals.visible = value < .98; flies.visible = value > .02; },
    tick(t) { for (const move of clouds) move(t); for (const move of rides) move(t); if (flock.visible) fly(t); },
  };
}
export const createFloats = () => ({ value: Array.from({ length: BALLOONS }, () => new THREE.Vector3(0, 0, .001)) });
