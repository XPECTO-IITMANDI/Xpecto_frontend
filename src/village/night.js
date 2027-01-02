import * as THREE from 'three';
import { inked } from './lively';
import { seeded } from './random';

const LANTERNS = 20, SPARKS = 110, SHELLS = 5;
const COLORS = ['#ffd23e', '#5cc0ff', '#ff6a5e', '#8df05a', '#ff7ad0'];

/** Round lights (or petals, with normal blending) that always face the viewer. `body` is the rest of the vertex shader, which calls `place(position, width)`; `ink` is the fragment shader. */
export function lights(attributes, uniforms, body, ink, blending = THREE.AdditiveBlending) {
  const geometry = new THREE.BufferGeometry(), pixels = { value: 900 }, size = new THREE.Vector2();
  for (const [name, [values, width]] of Object.entries(attributes)) geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, width));
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending, uniforms: { ...uniforms, pixels },
    vertexShader: `uniform float pixels;
      void place(vec3 at, float wide) { vec4 seen = modelViewMatrix * vec4(at, 1.); gl_PointSize = wide * pixels * projectionMatrix[1][1] * .5 / -seen.z; gl_Position = projectionMatrix * seen;
        // Its depth is that of something nearer, so that the ground doesn't cut into a glow.
        vec4 nearer = projectionMatrix * vec4(seen.xy, seen.z + min(1.2 + wide * .3, -seen.z * .4), 1.); gl_Position.z = nearer.z / nearer.w * gl_Position.w; }
      ${body}`,
    // Their colours are given as they look, but add up as light does.
    fragmentShader: `${ink.trimEnd().replace(/\}$/, '')} gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.), vec3(2.2)) * ${blending === THREE.NormalBlending ? '1.' : '1.6'};
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  points.frustumCulled = false; points.renderOrder = 5;
  points.onBeforeRender = renderer => { pixels.value = renderer.getDrawingBufferSize(size).y; };
  return points;
}

/**
 * What only shows after dark: a halo round every flame, lanterns drifting up, and fireworks over the mountains.
 * `flames` are the world positions of the torches and fires. `dark` is a shared uniform from 0 (day) to 1 (night).
 * `onShell(x, loud)` runs as each shell bursts, louder for a celebration than for the odd one in the distance.
 */
export function createNight(scene, flames, dark, onShell) {
  const random = seeded(91), time = { value: 0 }, loud = { value: 0 };
  const halos = lights({ position: [flames.flatMap(({ x, y, z }) => [x, y + .5, z]), 3], wide: [flames.map(({ size }) => size), 1] }, { dark, time }, `
    attribute float wide; uniform float dark; uniform float time; varying float vGlow;
    void main() { float flicker = .86 + .14 * sin(time * 7. + position.x * 5.) * sin(time * 4.3 + position.z * 3.); vGlow = dark * flicker; place(position, 6.4 * flicker * wide); }`, `
    varying float vGlow;
    void main() { float r = length(gl_PointCoord - .5) * 2.; float soft = max(0., 1. - r); gl_FragColor = vec4(vec3(1., .5, .16) * soft * soft * soft * .62 * vGlow, 1.); }`);

  // Paper lanterns, each with its own soft light. The negative shade makes them brightest at the bottom, by the candle.
  const paper = inked(new THREE.LatheGeometry([[.2, 0], [.36, .16], [.4, .6], [.3, .92], [0, 1]].map(p => new THREE.Vector2(...p)), 18), p => new THREE.Color('#ff7a1e').multiplyScalar(2.6 - 2.1 * p.y));
  const lanterns = new THREE.InstancedMesh(paper, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }), LANTERNS), body = new THREE.Object3D();
  lanterns.frustumCulled = false;
  const paths = Array.from({ length: LANTERNS }, (_, i) => ({ x: (random() - .5) * 70, z: -25 + random() * 40, start: i / LANTERNS + random() * .03, pace: .019 + random() * .009, size: .5 + random() * .3 }));
  const gleam = lights({ position: [new Array(LANTERNS * 3).fill(0), 3] }, { dark }, 'uniform float dark; varying float vGlow; void main() { vGlow = dark; place(position, 3.6); }',
    'varying float vGlow; void main() { float soft = max(0., 1. - length(gl_PointCoord - .5) * 2.); gl_FragColor = vec4(vec3(1., .52, .15) * soft * soft * .8 * vGlow, 1.); }');

  // Each shell is a ball of sparks that opens, hangs and falls. `shells` holds where and when it burst.
  const way = [], shell = [], shells = { value: Array.from({ length: SHELLS }, () => new THREE.Vector4(0, 0, 0, -99)) }, inks = { value: COLORS.map(css => new THREE.Color(css)) };
  for (let s = 0; s < SHELLS; s++) for (let i = 0; i < SPARKS; i++) {
    const up = random() * 2 - 1, turn = random() * Math.PI * 2, flat = Math.sqrt(1 - up * up), reach = .82 + random() * .18;
    way.push(Math.cos(turn) * flat * reach, up * reach, Math.sin(turn) * flat * reach); shell.push(s);
  }
  const sparks = lights({ position: [way, 3], shell: [shell, 1] }, { dark, loud, time, shells, inks }, `
    attribute float shell; uniform float dark; uniform float loud; uniform float time; uniform vec4 shells[${SHELLS}]; uniform vec3 inks[${SHELLS}]; varying vec3 vInk; varying vec4 vDay;
    void main() {
      vec4 from = shells[int(shell)]; float age = time - from.w;
      if (age < 0. || age > 2.4) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
      float left = 1. - age / 2.4;
      vInk = mix(inks[int(shell)], vec3(1.), smoothstep(.25, 0., age)) * left * left * (.75 + .25 * sin(age * 40. + position.x * 90.)) * dark;
      // Light hardly shows against a bright sky, so by day the sparks are solid.
      vDay = vec4(mix(pow(inks[int(shell)], vec3(.4545)), vec3(1.), smoothstep(.3, 0., age)), 1.) * smoothstep(0., .45, left) * (1. - dark) * loud;
      place(from.xyz + position * 5.2 * (1. - exp(-3.4 * age)) - vec3(0., age * age * .8, 0.), .5 + .5 * left);
    }`, `
    varying vec3 vInk; varying vec4 vDay;
    void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vInk * (smoothstep(1., 0., r) * .8 + smoothstep(.45, 0., r)), 0.) + vDay * smoothstep(.75, .5, r); }`, THREE.CustomBlending);
  Object.assign(sparks.material, { blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const all = [halos, lanterns, gleam, sparks];
  scene.add(...all);

  let next = Infinity, turn = 0, salute = null;
  const fire = (x, y, z, t, loud) => { shells.value[turn++ % SHELLS].set(x, y, z, t); onShell(x, loud); };
  return {
    /** A volley of fireworks, for the moment night falls. */
    celebrate() { next = time.value + .5; turn = 0; },
    /** Seven shells over one place, by day as well. */
    salute(x, z) { salute = { x, z, left: 7, next: time.value + .4 }; },
    tick(t) {
      time.value = t;
      const night = dark.value > .02;
      if (salute && t >= salute.next) {
        if (salute.left-- > 0) { fire(salute.x + (random() - .5) * 9, 10.5 + random() * 3.5, salute.z - 2 - random() * 3, t, .8); salute.next = t + (salute.left ? .5 : 2.4); } else salute = null;
      }
      loud.value = salute ? 1 : 0;
      for (const part of all) part.visible = night;
      sparks.visible = night || !!salute;
      if (!night) { next = Infinity; return; }
      if (next === Infinity) next = t + 3;
      if (!salute && t >= next) {
        const side = turn % 2 ? 1 : -1;
        fire(side * (11 + random() * 17), 7.5 + random() * 3.5, -23 - random() * 4, t, turn < 6 ? .45 : .1);
        next = t + (turn < 6 ? .35 + random() * .3 : 2.5 + random() * 4);
      }
      lanterns.material.opacity = dark.value;
      paths.forEach(({ x, z, start, pace, size }, i) => {
        const lap = (t * pace + start) % 1, grown = Math.min(1, lap * 8) * Math.min(1, (1 - lap) * 6);
        body.position.set(x + Math.sin(t * .3 + i) * .9, 2 + lap * 21, z + Math.cos(t * .24 + i * 2) * .7);
        body.rotation.set(Math.sin(t * .7 + i) * .1, i, 0); body.scale.setScalar(Math.max(.001, size * grown)); body.updateMatrix();
        lanterns.setMatrixAt(i, body.matrix);
        gleam.geometry.attributes.position.setXYZ(i, body.position.x, grown > .3 ? body.position.y + .4 : -90, body.position.z);
      });
      lanterns.instanceMatrix.needsUpdate = gleam.geometry.attributes.position.needsUpdate = true;
    },
  };
}
