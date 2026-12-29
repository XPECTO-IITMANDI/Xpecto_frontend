import * as THREE from 'three';
import { AIR, DONE } from './air';

/** Cards that turn to the viewer about their upright axis. `rows` are [x, y, z, size, own]. */
function cards(rows, uniforms, vertex, fragment, extra = {}) {
  const plane = new THREE.PlaneGeometry(1, 1), geometry = new THREE.InstancedBufferGeometry(); geometry.index = plane.index; geometry.setAttribute('position', plane.attributes.position);
  geometry.setAttribute('place', new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap(row => row.slice(0, 4))), 4)); geometry.setAttribute('own', new THREE.InstancedBufferAttribute(new Float32Array(rows.map(row => row[4])), 1)); geometry.instanceCount = rows.length;
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms, vertexShader: `uniform float time; attribute vec4 place; attribute float own; varying vec2 vUv_; varying float vOwn; varying float vAge; varying vec3 vAt;
    void main() { vUv_ = position.xy * 2.; vOwn = own; vAge = 0.; vec3 to = normalize(cameraPosition - place.xyz), right = normalize(vec3(to.z, 0., -to.x)), rise = normalize(mix(vec3(0., 1., 0.), cross(to, right), .5)), at; ${vertex} vAt = at; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }`,
    fragmentShader: `${AIR} varying vec2 vUv_; varying float vOwn; varying float vAge; varying vec3 vAt; void main() { ${fragment} ${DONE} }`, ...extra }));
  mesh.frustumCulled = false; mesh.renderOrder = 4; return mesh;
}

/** Burning fires, their sparks and smoke, and the steam over the kitchen's pots, from the marks that Blender left. */
export function createFires(scene, marks, air) {
  const of = kind => marks.filter(mark => mark[0] === kind), flames = of('flame'), rows = flames.flatMap(([, x, y, z, size], i) => size > 1 ? [0, 1, 2, 3, 4].map(k => [x + Math.sin(k * 2.4) * .34 * Math.min(1, k), y, z + Math.cos(k * 2.4) * .34 * Math.min(1, k), size * (k ? .72 : 1), i + k * .37]) : [[x, y, z, size, i * 1.7]]);
  const add = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const fire = cards(rows, { ...air }, `float lean = sin(time * 1.3 + own * 5.) * .12 * (position.y + .5); at = place.xyz + ((position.x * .82 + lean) * right + (position.y + .46) * 1.55 * rise + to * .12) * place.w;`, `
      vec2 p = vec2(vUv_.x, vUv_.y * .5 + .5); float t = time * 1.5 + vOwn * 13.; vec2 q = vec2(p.x * 1.6 + vOwn * 7., p.y * 1.7 - t);
      float n = puffs(q * 1.6) * .55 + puffs(q * 3.7 + 4.) * .3 + puffs(q * 8. + 9.) * .15, x = p.x + (n - .5) * 1.15 * p.y, wide = .62 * pow(max(0., 1. - p.y), .55) * smoothstep(-.08, .16, p.y);
      float body = smoothstep(wide, wide * .35, abs(x)) * smoothstep(1., .55, p.y + (.62 - n) * 1.15), core = body * body * smoothstep(.9, 0., p.y);
      vec3 color = mix(vec3(2.6, .42, .03), vec3(4.4, 1.9, .34), core) * body + vec3(2.2, 1.7, .9) * pow(core, 5.); color *= mix(.8, 1., dark); gl_FragColor = vec4(color, body * mix(.62, .25, dark));`, add);
  const EMBERS = 34, embers = cards(flames.filter(([, , , , size]) => size > .7).flatMap(([, x, y, z, size], i) => Array.from({ length: Math.round(EMBERS * Math.min(1, size)) }, (_, k) => [x, y + .3, z, size, k * .618 + i])), { ...air }, `
      vAge = fract(time * (.22 + fract(own * 7.3) * .2) + own); float a = own * 40. + vAge * 3.; vec3 up = vec3(sin(a) * (.15 + vAge * .8) + vAge * .9, vAge * 3.4, cos(a) * (.15 + vAge * .8)) * place.w; at = place.xyz + up + (position.x * right + position.y * rise) * .075 * (1. - vAge * .6);`,
    'float r = length(vUv_); if (r > 1.) discard; gl_FragColor = vec4(vec3(5., 1.5, .25) * (1. - r) * (1. - vAge) * (1. - vAge) * (.5 + .5 * sin(time * 20. + vOwn * 60.)) * mix(.5, 1., dark), 0.);', add);
  const plume = (list, many, high, wide) => list.flatMap(([, x, y, z, size]) => Array.from({ length: many }, (_, k) => [x, y, z, size * wide, k / many + high]));
  const smoke = cards([...plume(of('smoke'), 16, 2, 1), ...plume(flames.filter(([, , , , size]) => size > .7).map(([a, x, y, z, s]) => [a, x, y + 1.3 * s, z, s]), 13, 3, .8), ...plume(of('steam'), 7, 4, .55)], { ...air }, `
      float kind = floor(own); vAge = fract(time * (kind > 3.5 ? .3 : .075) + own); float steam = step(3.5, kind), size = (.35 + vAge * 2.1) * place.w * mix(1., .55, steam); vec3 drift = vec3(vAge * vAge * 2.6 + sin(own * 30. + time * .3) * .2 * vAge, vAge * mix(4.6, 1.7, steam), vAge * .5 + cos(own * 50.) * .3 * vAge) * place.w; at = place.xyz + drift + (position.x * right + position.y * rise) * size;`, `
      float r = length(vUv_), n = puffs(vUv_ * 1.7 + vOwn * 40. + time * .05) * .6 + puffs(vUv_ * 4.1 + vOwn * 90. - time * .08) * .4, body = smoothstep(1., .1, r + (n - .5) * .9); float steam = step(3.5, vOwn);
      float much = body * smoothstep(0., .12, vAge) * pow(1. - vAge, 1.5) * mix(.3, .34, steam); vec3 lit = mix(mix(vec3(.5, .52, .56), vec3(.95, .93, .9), steam), vec3(1.25, 1.15, 1.), n * (1. - vUv_.x * .4) * .6); lit = mix(lit, vec3(.05, .055, .075) + vec3(.32, .13, .04) * (1. - vAge) * (1. - vAge), dark); gl_FragColor = vec4(lit, much);`);
  smoke.renderOrder = 3; scene.add(fire, embers, smoke);
}
