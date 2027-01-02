import * as THREE from 'three';
import { lights } from './night';
import { TAU, seeded } from './random';

const SLOTS = 5, BITS = 26;
export const WATER = 0, SAND = 1, LAWN = 2;

/** What flies up where the island is tapped: a splash, a puff of sand, or leaves and petals. */
export function createPokes(scene, { wind }) {
  const random = seeded(8), way = [], own = [], pokes = { value: Array.from({ length: SLOTS }, () => new THREE.Vector4(0, 0, 0, -99)) };
  for (let s = 0; s < SLOTS; s++) for (let i = 0; i < BITS; i++) {
    const turn = (i + random() * .5) / BITS * TAU;
    // Every other bit stays low, so together they spread out as a ring.
    way.push(Math.cos(turn), i % 2 ? 0 : .55 + random() * .6, Math.sin(turn)); own.push(s, random());
  }
  const bits = lights({ position: [way, 3], own: [own, 2] }, { time: wind, pokes }, `
    attribute vec2 own; uniform float time; uniform vec4 pokes[${SLOTS}]; varying vec4 vInk;
    void main() {
      vec4 poke = pokes[int(own.x)]; float age = time - poke.w, span = position.y > 0. ? .8 : .95;
      if (age < 0. || age > span) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
      float left = 1. - age / span, kind = poke.y, high = position.y * (3.2 + own.y * 2.4);
      float reach = position.y > 0. ? age * (1. + own.y * 1.6) : (1. - exp(-3. * age)) * (kind < .5 ? 2.3 : 1.3);
      vec3 at = vec3(poke.x, kind < .5 ? -1.2 : kind < 1.5 ? -.6 : .1, poke.z) + vec3(position.x * reach, max(0., high * age - (kind > 1.5 ? 3.6 : 6.4) * age * age), position.z * reach);
      vInk = vec4(kind < .5 ? mix(vec3(.62, .93, 1.), vec3(1.), own.y) : kind < 1.5 ? mix(vec3(.98, .87, .6), vec3(1., .95, .78), own.y) : own.y < .4 ? vec3(.55, .85, .2) : own.y < .75 ? vec3(1., .55, .78) : vec3(1., .88, .32), smoothstep(0., .4, left));
      place(at, (kind < .5 ? .5 : .62) * (.6 + own.y * .7) * (.4 + .6 * left));
    }`, `
    varying vec4 vInk;
    void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vInk.rgb * (1. - .22 * smoothstep(.2, .9, r)), vInk.a * smoothstep(1., .8, r)); }`, THREE.NormalBlending);
  scene.add(bits);
  let turn = 0;
  return (x, z, kind) => pokes.value[turn++ % SLOTS].set(x, kind, z, wind.value);
}
