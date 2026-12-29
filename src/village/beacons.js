import * as THREE from 'three';
import { lights } from './night';
import { seeded } from './random';

const BITS = 46, BURST = 320;
// Written straight to the screen, so these are not converted to linear light.
const PAPER = [0xffd23e, 0xff5b4d, 0x4aa8ff, 0x7ddb3a, 0xffffff, 0xff7ad0].map(hex => new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace));
/** The colour that each kind of session glows in. */
const TINT = { events: 0xffb52e, workshops: 0x4df0d8, pronites: 0xe07bff };

/** GLSL for a scrap of paper that turns over as it falls. Set `spin` and `scrap` in the vertex shader. */
const SCRAP = `varying vec3 scrap; varying float spin;
  void main() {
    vec2 p = gl_PointCoord - .5; float c = cos(spin * .7), s = sin(spin * .7), side = cos(spin * 1.9);
    p = mat2(c, -s, s, c) * p;
    if (abs(p.x) > .3 || abs(p.y) > .44 * max(.12, abs(side))) discard;
    gl_FragColor = vec4(scrap * (side > 0. ? 1. : .78), 1.);
  }`;

function papers(count, random, extra, uniforms, body) {
  const way = [], start = [], ink = [];
  for (let i = 0; i < count; i++) {
    const turn = random() * Math.PI * 2, out = Math.sqrt(random());
    way.push(Math.cos(turn) * out, random(), Math.sin(turn) * out);
    start.push(random());
    const { r, g, b } = PAPER[i % PAPER.length]; ink.push(r, g, b);
  }
  return lights({ position: [way, 3], start: [start, 1], ink: [ink, 3] }, uniforms, `
    attribute float start; attribute vec3 ink; varying vec3 scrap; varying float spin; ${extra}
    void hide() { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; }
    void main() { scrap = ink; spin = 0.; ${body} }`, SCRAP, THREE.NormalBlending);
}

/**
 * Marks the buildings where something is on: a glow, two searchlights, rings on the grass and a little confetti.
 * burst() throws a cloud of confetti over one of them. `dark` is the shared uniform from 0 (day) to 1 (night).
 */
export function createBeacons(scene, spots, dark) {
  const random = seeded(57), time = { value: 0 };
  const glow = (geometry, uniforms, vertexShader, fragmentShader) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms, vertexShader: 'varying vec2 at; ' + vertexShader, fragmentShader: `varying vec2 at; ${fragmentShader.trimEnd().replace(/\}$/, '')} gl_FragColor.rgb = pow(gl_FragColor.rgb, vec3(2.2));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
    mesh.frustumCulled = false; mesh.renderOrder = 4;
    return mesh;
  };
  const beacons = new Map(spots.filter(spot => TINT[spot.id]).map(({ id, x, z, height }) => {
    const power = { value: 0 }, tint = { value: new THREE.Color().setHex(TINT[id], THREE.LinearSRGBColorSpace) }, shared = { time, dark, power, tint };
    const group = new THREE.Group();
    group.position.set(x, 0, z); group.visible = false;

    // Light round the whole building, always turned to the viewer.
    group.add(glow(new THREE.PlaneGeometry(1, 1), shared, `uniform float time;
      void main() { at = position.xy * 2.; vec4 seen = modelViewMatrix * vec4(0., ${(height * .45).toFixed(1)}, 0., 1.); seen.z += 9.; seen.xy += position.xy * (${(height * 2.7).toFixed(1)} + sin(time * 2.2)); gl_Position = projectionMatrix * seen; }`, `
      uniform float dark; uniform float power; uniform vec3 tint;
      void main() { float soft = max(0., 1. - length(at)); gl_FragColor = vec4(tint * soft * soft * power * mix(.3, .52, dark), 1.); }`));

    const rings = glow(new THREE.PlaneGeometry(19, 19).rotateX(-Math.PI / 2), shared, 'void main() { at = position.xz / 9.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', `
      uniform float time; uniform float dark; uniform float power; uniform vec3 tint;
      float ring(float r, float age) { return smoothstep(.055, 0., abs(r - .52 - age * .46)) * (1. - age) * smoothstep(0., .12, age); }
      void main() { float r = length(at); float light = ring(r, fract(time * .4)) + ring(r, fract(time * .4 + .5)); gl_FragColor = vec4(tint * light * power * mix(.85, .7, dark), 1.); }`);
    // The lawns are a little uneven.
    rings.position.y = .16; Object.assign(rings.material, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    group.add(rings);

    for (const side of [-1, 1]) group.add(glow(new THREE.PlaneGeometry(1, 1, 1, 12), { ...shared, side: { value: side } }, `uniform float time; uniform float side;
      void main() {
        at = position.xy + vec2(0., .5);
        float lean = side * (.34 + .26 * sin(time * .55 + side));
        vec3 foot = vec3(side * 1.6, ${(height * .55).toFixed(1)}, -1.), tip = foot + vec3(sin(lean), cos(lean), -.3) * 23.;
        vec4 low = modelViewMatrix * vec4(foot, 1.), high = modelViewMatrix * vec4(tip, 1.), seen = mix(low, high, at.y);
        vec2 along = normalize(high.xy - low.xy);
        seen.xy += vec2(-along.y, along.x) * at.x * mix(.7, 6.5, at.y);
        gl_Position = projectionMatrix * seen;
      }`, `
      uniform float dark; uniform float power; uniform vec3 tint;
      void main() { float across = max(0., 1. - abs(at.x) * 2.), far = 1. - at.y; gl_FragColor = vec4(mix(tint, vec3(1.), .45) * across * across * far * far * power * mix(.5, .62, dark), 1.); }`));

    group.add(papers(BITS, random, 'uniform float time; uniform float power;', { time, power }, `
      if (start > power) { hide(); return; }
      float age = fract(time * .3 + start) * 3.3;
      place(vec3(position.x * (1.2 + age * 1.5) + sin(age * 5. + start * 40.) * .22, ${(height * .8).toFixed(1)} + (6.4 + position.y * 2.) * age - 2.7 * age * age, position.z * (1.2 + age * 1.5)), .5 * smoothstep(0., .25, age) * smoothstep(3.3, 2.9, age));
      spin = time * 4. + start * 50.;`));
    scene.add(group);
    return [id, { group, power, goal: 0, x, z, height }];
  }));

  const born = { value: -99 }, from = { value: new THREE.Vector3() };
  const burst = papers(BURST, random, 'uniform float time; uniform float born; uniform vec3 from;', { time, born, from }, `
    float age = time - born - start * .5;
    if (age < 0. || age > 6.) { hide(); return; }
    float rise = 1. - exp(-age * 2.1);
    place(from + vec3(position.x * 7.5 * rise + sin(age * 3.4 + start * 40.) * .35, (5. + position.y * 7.) * rise - age * age * .2 - age * .75, position.z * 5. * rise), .62 * smoothstep(6., 5., age));
    spin = time * 5. + start * 60.;`);
  burst.visible = false;
  scene.add(burst);

  return {
    show(ids) { for (const [id, beacon] of beacons) beacon.goal = ids.includes(id) ? 1 : 0; },
    burst(id) {
      const beacon = beacons.get(id);
      if (!beacon) return;
      from.value.set(beacon.x, beacon.height * .7, beacon.z);
      born.value = time.value;
    },
    tick(t) {
      const step = t - time.value;
      time.value = t;
      for (const beacon of beacons.values()) {
        // While the village holds still, time does not pass and the light is simply on or off.
        beacon.power.value = step > 0 ? THREE.MathUtils.clamp(beacon.power.value + Math.sign(beacon.goal - beacon.power.value) * step, 0, 1) : beacon.goal;
        if (Math.abs(beacon.goal - beacon.power.value) < step) beacon.power.value = beacon.goal;
        beacon.group.visible = beacon.power.value > 0;
      }
      burst.visible = t - born.value < 7;
    },
  };
}
