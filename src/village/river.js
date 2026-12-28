import * as THREE from 'three';
import { Kit, WOOD, WOOD_DARK } from './kit';
import { seeded } from './random';
import { SHADE } from './weather';

/**
 * The river, after the Uhl at Kamand: out of the high valley, over a waterfall, between the buildings and into the sea.
 * Each row is [x, z, height of the water, half its width].
 */
const COURSE = [
  [33, -66, 10.6, 1.2], [30, -52, 9, 1.2], [25.6, -42, 7.8, 1.3], [28.4, -33, 6.6, 1.3], [26.2, -26.4, 5.7, 1.4], [25.7, -22, 5.4, 1.7], [25.5, -20.9, 2.7, 1.75], [25.3, -20.1, -.1, 1.95],
  [24.9, -18.2, -.34, 1.9], [23.8, -13, -.34, 1.5], [21.8, -8, -.34, 1.35], [19.8, -3.6, -.34, 1.28], [21, -.2, -.34, 1.3], [24.6, 2.6, -.34, 1.4], [28.4, 6, -.34, 1.6], [31.4, 9.6, -.38, 1.8],
  [32.9, 11.4, -.92, 2.1], [35, 14, -1.14, 2.6], [37.4, 17, -1.3, 3.2],
];
const curve = i => new THREE.CatmullRomCurve3(COURSE.map(row => new THREE.Vector3(row[0], row[i], row[1])), false, 'centripetal');
const STEPS = 230, line = curve(2).getPoints(STEPS), wide = curve(3).getPoints(STEPS).map(point => point.y);
/** Where the river leaves the hills, at the foot of the waterfall. */
export const FALLS = [25.3, -.1, -19.9];
/** The points of the river that cross the island's own ground, past the waterfall. */
const LOWLAND = line.findIndex(point => point.y < -.3 && point.z > -20);

/** How far a spot is from the middle of the river, with the water's height and half its width there. */
export function stream(x, z) {
  let best = Infinity, at = 0;
  for (let i = 0; i <= STEPS; i++) { const d = (line[i].x - x) ** 2 + (line[i].z - z) ** 2; if (d < best) { best = d; at = i; } }
  return { away: Math.sqrt(best), y: line[at].y, wide: wide[at] };
}
const across = i => { const a = line[Math.max(0, i - 1)], b = line[Math.min(STEPS, i + 1)], dx = b.x - a.x, dz = b.z - a.z, n = Math.hypot(dx, dz) || 1; return [-dz / n, dx / n]; };

/** The outline of the river on the island, `out` units wider than the water, for painting. */
export function riverbed(c, out) {
  c.beginPath();
  for (const side of [1, -1]) for (let k = LOWLAND - 6; k <= STEPS; k++) {
    const i = side > 0 ? k : STEPS - (k - LOWLAND + 6), [nx, nz] = across(i), r = (wide[i] + out) * side;
    c.lineTo(line[i].x + nx * r, line[i].z + nz * r);
  }
  c.closePath();
}

/** A strip along the river. `profile` is [part of half the width, drop below the water, extra width] from bank to bank. */
function strip(profile, from = 0) {
  const at = [], flow = [], side = [], steep = [], index = [], n = profile.length;
  let run = 0;
  for (let i = from; i <= STEPS; i++) {
    const p = line[i], q = line[Math.max(from, i - 1)], [nx, nz] = across(i), long = p.distanceTo(q);
    run += long;
    const fall = long ? THREE.MathUtils.clamp((q.y - p.y) / long * 1.25, 0, 1) : 0;
    for (const [part, drop, extra] of profile) {
      const r = part * wide[i] + Math.sign(part) * extra;
      at.push(p.x + nx * r, p.y - drop, p.z + nz * r); flow.push(run); side.push(part * wide[i]); steep.push(fall, wide[i]);
    }
    if (i < STEPS) for (let k = 0; k < n - 1; k++) { const a = (i - from) * n + k, b = a + 1, c = a + n, d = c + 1; index.push(a, b, c, b, d, c); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 1));
  geometry.setAttribute('side', new THREE.Float32BufferAttribute(side, 1));
  geometry.setAttribute('steep', new THREE.Float32BufferAttribute(steep, 2));
  geometry.setIndex(index); geometry.computeVertexNormals();
  return geometry;
}

/** The banks and the stony bed, for the kit that holds everything fixed. */
export function bed(k) {
  const shape = strip([[-1, -.31, .3], [-1, -.24, .08], [-.86, .16, 0], [-.4, .5, 0], [0, .6, 0], [.4, .5, 0], [.86, .16, 0], [1, -.24, .08], [1, -.31, .3]], LOWLAND - 6);
  for (const name of ['flow', 'side', 'steep']) shape.deleteAttribute(name);
  k.add(shape, p => p.y > -.2 ? '#8a6236' : p.y > -.62 ? '#a99a80' : '#7f9a92', 0, 0, 0, { shade: 0, skin: 'rock' });
}

/** The moving water, from the high valley to the sea. */
export function createRiver({ wind: time, dark, floats }) {
  const geometry = strip([[-1, 0, .04], [-.5, 0, 0], [0, 0, 0], [.5, 0, 0], [1, 0, .04]]);
  const material = new THREE.ShaderMaterial({
    transparent: true, fog: true, side: THREE.DoubleSide, uniforms: { time, dark, floats, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } },
    vertexShader: `attribute float flow; attribute float side; attribute vec2 steep; varying vec3 vRun; varying float vWide; varying vec2 vAt;
      #include <fog_pars_vertex>
      void main() { vRun = vec3(side, flow, steep.x); vWide = steep.y; vAt = position.xz; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float time; uniform float dark; varying vec3 vRun; varying float vWide; varying vec2 vAt; ${SHADE}
      #include <fog_pars_fragment>
      void main() {
        float fall = smoothstep(.35, .9, vRun.z), pace = mix(1.5, 5., fall);
        vec2 p = vec2(vRun.x * 1.7, vRun.y * mix(.5, .34, fall) - time * pace * .5);
        float streaks = puffs(p + 9.) * .6 + puffs(p * vec2(2.3, 2.1) + 31.) * .4, bank = vWide - abs(vRun.x);
        float ripple = puffs(vAt * 1.3 + vec2(0., -time * .8)), foam = smoothstep(.56, .7, streaks + fall * .12);
        // The water breaks along the banks and turns white where it falls.
        foam = max(foam * .85, smoothstep(.26, .06, bank + (ripple - .5) * .22));
        vec3 color = mix(vec3(.035, .42, .47), vec3(.13, .62, .62), ripple * .6 + smoothstep(1.1, .1, bank) * .5);
        color = mix(color, vec3(.9, .99, 1.), max(foam, fall * (.35 + .5 * streaks)));
        color = shaded(color, shade(vAt, time) * .8, dark);
        color = mix(color, color * vec3(.06, .11, .27) + vec3(.004, .014, .06) + foam * vec3(.05, .09, .19), dark);
        gl_FragColor = vec4(color, smoothstep(-1.33, -1.05, 0. - max(0., vAt.y - 11.5) * .24));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const river = new THREE.Mesh(geometry, material);
  river.renderOrder = 1;
  return river;
}

/** Boulders in the water and along its banks, as [x, y, z, size, turn]. */
export function boulders() {
  const random = seeded(29), spots = [];
  for (let i = LOWLAND - 12; i < STEPS - 6; i++) for (const side of [-1, 1]) {
    if (random() < .36) continue;
    const [nx, nz] = across(i), wet = i > LOWLAND + 4 && random() < .16, r = wet ? (random() - .5) * wide[i] : (wide[i] + .1 + random() * .42) * side, size = wet ? .3 + random() * .3 : .2 + random() ** 2 * .52;
    const x = line[i].x + nx * r, z = line[i].z + nz * r;
    if (Math.hypot(x - BRIDGE[0], z - BRIDGE[1]) < 2.4) continue;
    spots.push([x, line[i].y - (wet ? .12 : -.06), z, size, random() * 6]);
  }
  return spots;
}

/** Where the path to the lookout crosses the river, and which way the bridge runs. */
export const BRIDGE = [21.5, .35, .36];
/** A steel truss bridge with a plank deck, like the ones over the Uhl. */
export function bridge(k) {
  const STEEL = '#c2503a', LONG = 5.2, bays = 5, high = 1.5;
  k.put(BRIDGE[0], 0, BRIDGE[1], BRIDGE[2], () => {
    for (let i = 0; i < 11; i++) k.box(LONG / 11 - .05, .16, 2.1, i % 3 ? WOOD : '#a8662f', -LONG / 2 + (i + .5) * LONG / 11, -.03, 0);
    for (const s of [-1, 1]) {
      k.box(.55, .7, .7, '#b9b2a3', s * (LONG / 2 + .1), -.5, -1.1, { skin: 'stone' }).box(.55, .7, .7, '#b9b2a3', s * (LONG / 2 + .1), -.5, 1.1, { skin: 'stone' });
      const z = s * 1.12, step = LONG / bays, x = i => -LONG / 2 + i * step;
      k.box(LONG + .1, .17, .15, STEEL, 0, .04, z, { skin: 'metal' }).box(LONG - step * 1.1, .17, .15, STEEL, 0, high, z, { skin: 'metal' });
      for (let i = 1; i < bays; i++) k.box(.13, high, .13, STEEL, x(i), .1, z, { skin: 'metal' });
      k.beam([x(0), .12, z], [x(1), high + .08, z], .15, STEEL, { skin: 'metal' }).beam([x(bays), .12, z], [x(bays - 1), high + .08, z], .15, STEEL, { skin: 'metal' });
      for (let i = 1; i < bays - 1; i++) k.beam([x(i + i % 2), .14, z], [x(i + 1 - i % 2), high + .06, z], .1, STEEL, { skin: 'metal' });
    }
    for (const x of [-LONG / 2 + LONG / bays, LONG / 2 - LONG / bays]) k.box(.13, .13, 2.3, WOOD_DARK, x, high + .05, 0);
  });
}
