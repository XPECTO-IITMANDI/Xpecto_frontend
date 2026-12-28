import * as THREE from 'three';
import { SLATE } from './campus';
import { GOLD, Kit, STONE, STONE_DARK, WOOD, WOOD_DARK } from './kit';
import { lights } from './night';
import { door, spokes } from './props';
import { seeded } from './random';

/** Where the great lamp stands: on a knoll straight behind the campus hall. */
export const LAMP = [-.5, -18.4];
const FOOT = 1.05, GLASS = 5.35;

/** Its tower, in courses of stone and deodar as hill temples are built, for the kit that holds what never moves. */
export function lampTower(k) {
  const random = seeded(5);
  k.put(LAMP[0], 0, LAMP[1], 0, () => {
    k.turned([[3.1, -.3], [2.9, .25], [2.35, .8], [1.9, FOOT], [0, FOOT]], p => p.y > .7 ? '#7dbb3c' : '#9a93a0', 0, 0, 0, { sides: 11, skin: 'rock' });
    for (let i = 0; i < 9; i++) { const a = i * .7 + random() * .3; k.add(new THREE.DodecahedronGeometry(.55 + random() * .4, 0), i % 2 ? '#a9a2ae' : '#8f8998', Math.sin(a) * 2.7, .15, Math.cos(a) * 2.5, { skin: 'rock', shade: .4, ry: a }); }
    k.box(2.9, .35, 2.9, STONE_DARK, 0, FOOT, 0).box(2.5, .3, 2.5, STONE, 0, FOOT + .3, 0);
    for (let i = 0; i < 9; i++) k.box(i % 2 ? 2.06 : 1.94, i % 2 ? .14 : .32, i % 2 ? 2.06 : 1.94, i % 2 ? WOOD_DARK : STONE, 0, FOOT + .6 + Math.floor(i / 2) * .46 + (i % 2) * .32, 0, { round: .05 });
    door(k, 0, FOOT + .3, 1, { w: .75, h: 1.25 });
    // A carved balcony runs round under the lantern.
    k.box(2.9, .16, 2.9, WOOD_DARK, 0, GLASS - 2, 0).box(2.7, .12, 2.7, WOOD, 0, GLASS - 1.86, 0);
    for (const s of [-1, 1]) {
      k.box(2.9, .1, .1, WOOD, 0, GLASS - 1.3, s * 1.38).box(.1, .1, 2.9, WOOD, s * 1.38, GLASS - 1.3, 0);
      for (let i = 0; i < 7; i++) k.box(.1, .5, .08, WOOD_DARK, -1.35 + i * .45, GLASS - 1.76, s * 1.38).box(.08, .5, .1, WOOD_DARK, s * 1.38, GLASS - 1.76, -1.35 + i * .45);
    }
    k.cyl(.98, 1.1, .4, GOLD, 0, GLASS - 1.74, 0, { sides: 8 }).cyl(1.04, .98, .22, GOLD, 0, GLASS + .78, 0, { sides: 8 });
    spokes(8, a => k.box(.12, 2.2, .12, GOLD, Math.sin(a) * .93, GLASS - 1.4, Math.cos(a) * .93, { ry: a, skin: 'metal' }));
    k.roof(3.3, 1.05, SLATE, 0, GLASS + 1.1, 0, { top: .26, trim: GOLD }).box(.8, .4, .8, WOOD, 0, GLASS + 2.05, 0).roof(1.7, .85, SLATE, 0, GLASS + 2.45, 0, { trim: GOLD });
    k.turned([[.16, 0], [.1, .14], [.17, .28], [.05, .5], [0, .85]], GOLD, 0, GLASS + 3.25, 0, { sides: 8 });
  });
}

/**
 * The light in the lantern. `set(power)` says how strongly it burns, from 0 (dark) to 1, when a beam also stands over
 * the valley. The light follows within a second, or at once with `now`.
 */
export function createLamp(scene, dark) {
  const cold = new THREE.Color('#34406e'), warm = new THREE.Color('#ffb52e'), full = new THREE.Color('#fff3b8'), power = { value: 0 }, time = { value: 0 };
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.86, .86, 2.2, 8).translate(0, -.3, 0), new THREE.MeshBasicMaterial({ color: cold }));
  const flame = new THREE.Mesh(new Kit().turned([[0, 0], [.42, .3], [.36, .8], [.12, 1.4], [0, 1.75]], '#fff6cf', 0, -1.2, 0, { sides: 9, shade: 0, skin: 'plain' }).geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  const lantern = new THREE.Group();
  lantern.position.set(LAMP[0], GLASS, LAMP[1]); lantern.add(glass, flame);
  const halo = lights({ position: [[LAMP[0], GLASS, LAMP[1]], 3] }, { power, dark, time }, `uniform float power; uniform float dark; uniform float time; varying float vGlow;
    void main() { vGlow = power * (.93 + .07 * sin(time * 3.1)) * mix(.8, 1.15, dark); place(position, 7. + power * 13.); }`, `varying float vGlow;
    void main() { float soft = max(0., 1. - length(gl_PointCoord - .5) * 2.); gl_FragColor = vec4(vec3(1., .66, .24) * soft * soft * vGlow, 1.); }`);
  // The beam is a flat strip that always turns to the viewer.
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 10), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { power, time, dark }, vertexShader: `varying vec2 at;
    void main() { at = position.xy + vec2(0., .5); vec4 low = modelViewMatrix * vec4(0., 0., 0., 1.), high = modelViewMatrix * vec4(0., 60., 0., 1.), seen = mix(low, high, at.y); vec2 along = normalize(high.xy - low.xy + 1e-5);
      seen.xy += vec2(-along.y, along.x) * at.x * mix(2.4, 9., at.y); gl_Position = projectionMatrix * seen; }`, fragmentShader: `uniform float power; uniform float time; uniform float dark; varying vec2 at;
    void main() { float edge = max(0., 1. - abs(at.x) * 2.), core = pow(edge, 5.); float on = smoothstep(.97, 1., power) * (.9 + .1 * sin(time * 2.));
      gl_FragColor = vec4((vec3(1., .72, .3) * edge * edge * .6 + vec3(1., .95, .75) * core * .7) * pow(1. - at.y, 1.3) * on * mix(.75, 1., dark), 1.); }` }));
  beam.position.copy(lantern.position); beam.frustumCulled = false; beam.renderOrder = 6;
  scene.add(lantern, halo, beam);
  let goal = 0, before = 0;
  const show = () => {
    const v = power.value;
    glass.material.color.copy(cold).lerp(warm, Math.min(1, v * 1.35)).lerp(full, Math.max(0, v - .7) * 1.6);
    flame.visible = v > .02; flame.scale.set(.5 + v * .7, .35 + v * .75, .5 + v * .7); halo.visible = v > .02; beam.visible = v > .97;
  };
  show();
  return {
    /** The middle of the light, for sparks to fly to. */
    at: lantern.position,
    set(value, now = false) { goal = value; if (now) { power.value = value; show(); } },
    tick(t) {
      const step = Math.max(0, t - before); before = t; time.value = t;
      if (power.value !== goal) { power.value = step ? goal > power.value ? Math.min(goal, power.value + step * .8) : Math.max(goal, power.value - step * .8) : goal; show(); }
      flame.rotation.y = t * 1.3;
    },
  };
}
