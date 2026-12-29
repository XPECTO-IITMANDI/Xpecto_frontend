import * as THREE from 'three';
import { inked } from './lively';
import { lights } from './night';

/** The middle of the great lamp's lantern, on a knoll straight behind the campus hall. */
const LAMP = [-.5, -18.4], GLASS = 6.4;

/**
 * The light in the lantern. `set(power)` says how strongly it burns, from 0 (dark) to 1, when a beam also stands over
 * the valley. The light follows within a second, or at once with `now`.
 */
export function createLamp(scene, dark) {
  const cold = new THREE.Color('#34406e'), warm = new THREE.Color('#ffb52e'), full = new THREE.Color('#fff3b8'), power = { value: 0 }, time = { value: 0 };
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.86, .86, 2.1, 8, 1, true).rotateY(Math.PI / 8).translate(0, -.12, 0), new THREE.MeshBasicMaterial({ color: cold, transparent: true, opacity: .42, depthWrite: false }));
  const flame = new THREE.Mesh(inked(new THREE.LatheGeometry([[0, 0], [.34, .3], [.29, .8], [.1, 1.4], [0, 1.75]].map(p => new THREE.Vector2(...p)), 20).translate(0, -1.2, 0), p => new THREE.Color('#ffb040').multiplyScalar(4.5 - p.y * 1.6)), new THREE.MeshBasicMaterial({ vertexColors: true }));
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
      gl_FragColor = vec4((vec3(1., .5, .12) * edge * edge * .5 + vec3(1., .85, .55) * core * .9) * pow(1. - at.y, 1.3) * on * mix(.6, 1., dark), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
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
